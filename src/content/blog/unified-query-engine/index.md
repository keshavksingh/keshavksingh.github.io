---
title: "How I Turned Spark Connect Into a Multi-Tenant Query Engine"
description: "Why federated query engines need to separate compute identity from data identity — and how I built one on Spark Connect with per-user credential isolation."
pubDate: "2026-07-12"
author: "Keshav Singh"
tags: ["Spark Connect", "Distributed Systems", "Data Engineering", "Multi-Tenant", "Credential Isolation", "Cross-Cloud", "Federated Query"]
---

## The Identity Problem

Every federated query engine in production today has the same architectural flaw: the platform authenticates to data sources on behalf of users.

An analyst needs to JOIN a customer table in Azure Data Lake Storage with transactions in BigQuery. They add enrichment data from Snowflake. In every industry-leading federated engine, that analyst does not authenticate as themselves. They authenticate as the platform. The audit trail says "platform service account accessed BigQuery" — not "Jane from Finance accessed BigQuery."

This was acceptable when data lived in one cloud and one team ran all the queries. It is not acceptable in 2026 — when data spans three clouds, zero-trust mandates are becoming compliance requirements, and regulators are asking for per-user audit trails at the storage layer, not compensating controls in an application log.

The structural cause is that these engines conflate two identities that should be separate: the **compute identity** (who runs the query) and the **data identity** (who accesses the data). I call separating them **Identity-Split Architecture**.

This post is the technical story of building a federated query engine — [UnifiedQueryEngine](https://github.com/keshavksingh/Unified-Query-Engine) — that implements it. The platform provides the compute; the user provides the identity. No admin provisions anything. No credential is shared between users. No credential persists beyond the query.

If you are building a multi-tenant data platform and your security team is flagging shared service principals, or your compliance team cannot produce per-user data access reports from the storage layer's native audit log — this is the architecture that solves those problems.

---

## What Identity-Split Changes

<div class="themed-svg">
<img class="svg-light" src="/images/blog/unified-query-engine/00-identity-split.svg" alt="Where does user identity go? Two panels. Traditional, shared service principal: Jane, Alex and Sam all go through a query engine that authenticates as itself, so ADLS, BigQuery and Snowflake each see the same service account, and the storage audit log shows platform-svc-acct three times. Who accessed what is unknown. Identity-Split, per-user credentials: the query engine provides compute only, and each user reaches the source as themselves, so the audit log shows jane@company.com to ADLS, alex@company.com to BigQuery and sam@company.com to Snowflake. Full per-user traceability. Below, what the split changes: audit trails become real, because the storage provider's native log records the individual; least privilege becomes possible, because each credential carries only its user's permissions; and self-service becomes real, because a team registers credentials and queries immediately with no ticket.">
<img class="svg-dark" src="/images/blog/unified-query-engine/00-identity-split-dark.svg" alt="Where does user identity go? Two panels. Traditional, shared service principal: Jane, Alex and Sam all go through a query engine that authenticates as itself, so ADLS, BigQuery and Snowflake each see the same service account, and the storage audit log shows platform-svc-acct three times. Who accessed what is unknown. Identity-Split, per-user credentials: the query engine provides compute only, and each user reaches the source as themselves, so the audit log shows jane@company.com to ADLS, alex@company.com to BigQuery and sam@company.com to Snowflake. Full per-user traceability. Below, what the split changes: audit trails become real, because the storage provider's native log records the individual; least privilege becomes possible, because each credential carries only its user's permissions; and self-service becomes real, because a team registers credentials and queries immediately with no ticket.">
</div>

Separating compute identity from data identity changes three things that matter to anyone running a data platform:

**Audit trails become real.** When every query to ADLS comes from the same service principal, the storage-side audit log cannot answer "which human accessed this data." With per-user credentials, the storage layer's own audit log records the individual. In healthcare, finance, and government, this is the difference between "we have an application log that maps queries to users" and "the storage provider's native audit trail shows exactly who accessed what." Regulators accept the second. They question the first.

**Least-privilege becomes possible.** With a shared service principal, the credential needs access to every dataset that any user might query. With per-user credentials, each user's credential has only their permissions. The storage layer enforces access control natively — the platform does not need to replicate it.

**Self-service becomes real.** A team that wants to query a new S3 bucket registers their own credentials and runs queries immediately. No ticket. No admin. No waiting.

The infrastructure impact is equally concrete. Identity-Split means credential isolation happens at the session level, not the infrastructure level. A 10-user deployment and a 50-user deployment run the same 16 containers — 3 Spark pools of 9 containers, plus API, workers, database, cache, and frontend. Without per-session isolation, per-tenant Spark pools at 10 tenants would require 30+ containers. The only thing that scales with users is Redis keys.

| # | Source | Protocol | Auth Model |
|---|--------|----------|------------|
| 1 | Azure Data Lake Storage Gen2 | ABFS (Hadoop) | OAuth2 (service principal) |
| 2 | Microsoft OneLake (Fabric) | ABFS (Hadoop) | OAuth2 (service principal) |
| 3 | Amazon S3 | S3A (Hadoop) | Access key + secret key |
| 4 | Google Cloud Storage | GCS Connector (Hadoop) | Service account JSON → OAuth2 |
| 5 | Google BigQuery | Spark BigQuery Connector | Service account JSON |
| 6 | Azure SQL Database | JDBC | OAuth2 (AAD token) |
| 7 | Azure Synapse Dedicated Pool | JDBC | OAuth2 (AAD token) |
| 8 | Azure Synapse Serverless Pool | JDBC | OAuth2 (AAD token) |
| 9 | Snowflake | Spark Snowflake Connector | Username + password |
| 10 | Databricks | JDBC | Personal access token |

Ten data sources. Seven distinct authentication models. Three clouds. One SQL interface — where every query carries the user's own identity. No existing federated query engine — open source or commercial — ships per-user credential isolation on shared compute infrastructure. This is the gap.

---

## The Bet: Spark Connect as a Multi-Tenant Engine

I made a bet that most Spark engineers would consider unwise: use Spark Connect — a batch-oriented gRPC protocol introduced in Spark 3.4 — as the backbone of an interactive, multi-tenant query engine with per-user credential isolation.

Spark Connect's design is straightforward. A thin client sends a logical plan (or SQL string) over gRPC to a Spark Connect server. The server compiles and executes it on a Spark cluster. The client gets back Arrow-encoded results. The protocol decouples the client from the JVM.

The problems with using it for per-user isolation are structural:

1. **Sessions share a SparkContext.** Every `SparkSession` created against the same Connect server shares the underlying `SparkContext`. Configuration set on one session can leak to others through global state.

2. **Hadoop FileSystem instances are cached and shared.** Hadoop's `FileSystem.get()` caches filesystem instances in a JVM-static map keyed by URI scheme + authority + user. Two sessions reading from the same ADLS storage account get the **same** `AzureBlobFileSystem` instance — with whatever credentials were configured first.

3. **Credential configuration is JVM-global.** The standard way to configure Azure ABFS credentials (`fs.azure.account.oauth2.client.secret`) is set at the SparkContext level. Per-session settings are meaningless because the cached FileSystem instance ignores subsequent configuration changes.

None of these are bugs. Spark Connect was designed for data engineers working in notebooks, not for multi-tenant services. But I found an architectural seam that makes per-user isolation viable: **`spark.stop()` in Connect mode releases the gRPC session but does NOT call `SparkContext.stop()` or `FileSystem.closeAll()`.**

This means the shared SparkContext and its thread pools survive across sessions. I can create an ephemeral `SparkSession` per query, tag it with a `user_id`, resolve credentials at query time via Redis, and stop the session when the query completes — without tearing down the engine for other users.

<div class="themed-svg">
<img class="svg-light" src="/images/blog/unified-query-engine/01-system-architecture.svg" alt="How a query flows through UnifiedQueryEngine. Users reach a React frontend, which calls FastAPI over REST. FastAPI reads Fernet-encrypted credentials from PostgreSQL 16 and dispatches queries to three Celery workers. The workers store encrypted tokens in Redis 7 and send each query over gRPC, tagged with the user_id, to one of three shared Spark pools (A, B and C, each a master, a worker and a Connect server). The pools read the user's token from Redis and reach the data sources as that user: Azure (ADLS, OneLake, SQL), AWS (S3), GCP (GCS, BigQuery) and SaaS (Snowflake, Databricks). Redis is the coordination bus for tokens, pool semaphores and circuit-breaker state. The same 16 containers serve 10 users or 50; only Redis keys scale with users.">
<img class="svg-dark" src="/images/blog/unified-query-engine/01-system-architecture-dark.svg" alt="How a query flows through UnifiedQueryEngine. Users reach a React frontend, which calls FastAPI over REST. FastAPI reads Fernet-encrypted credentials from PostgreSQL 16 and dispatches queries to three Celery workers. The workers store encrypted tokens in Redis 7 and send each query over gRPC, tagged with the user_id, to one of three shared Spark pools (A, B and C, each a master, a worker and a Connect server). The pools read the user's token from Redis and reach the data sources as that user: Azure (ADLS, OneLake, SQL), AWS (S3), GCP (GCS, BigQuery) and SaaS (Snowflake, Databricks). Redis is the coordination bus for tokens, pool semaphores and circuit-breaker state. The same 16 containers serve 10 users or 50; only Redis keys scale with users.">
</div>

**Video walkthrough:**

<div class="video-embed">
<iframe src="https://www.youtube.com/embed/0BRUGGJJEUw?rel=0" title="UnifiedQueryEngine: Multi-Tenant Federated Query Engine" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen loading="lazy"></iframe>
</div>

Here is the per-user session creation — the code that makes the bet concrete:

```python
def _execute_multi_table_sync(self, connect_url, sql, user_id, table_configs):
    from pyspark.sql import SparkSession

    spark = None
    try:
        builder = (
            SparkSession.builder.remote(connect_url)
            .appName(f"user_{user_id}_{uuid.uuid4().hex[:8]}")
            # user_id for JVM-side credential providers:
            # spark.query.user_id → readable via SparkSession.active() on driver
            # spark.hadoop.fs.redis.query.user.id → propagated to executors
            #   via per-job Hadoop Configuration
            .config("spark.query.user_id", user_id)
            .config("spark.hadoop.fs.redis.query.user.id", user_id)
            # GCS: explicit per-session Redis key override because GCS connector
            # propagation is less reliable on executors
            .config("spark.hadoop.fs.gs.redis.key", f"spark:token:gcs:{user_id}")
            # Disable ABFS FileSystem cache per-session
            .config("spark.hadoop.fs.abfss.impl.disable.cache", "true")
        )
        spark = builder.getOrCreate()
```

Every session carries the user's identity in two forms: `spark.query.user_id` (readable by the driver via `SparkSession.active()`) and `spark.hadoop.fs.redis.query.user.id` (propagated to executors via per-job Hadoop Configuration). The credential providers running in the JVM read this identity, construct a user-scoped Redis key, and fetch the right credentials.

That last line — `fs.abfss.impl.disable.cache=true` — seemed like the safe default. It turned out to be the worst decision I made in the project.

---

## When the Garbage Collector Corrupts Your Data

I shipped the cache-disabling configuration and ran integration tests. Single-user queries: perfect. Two concurrent users: fine. Three simultaneous Delta writes to ADLS: one produced 0-byte Parquet files. Not every time. Not predictably. Just often enough to be terrifying.

The root cause took days to find.

With `fs.abfss.impl.disable.cache=true`, each Spark task creates a new `AzureBlobFileSystem` instance. These uncached instances have no long-lived reference — the only reference is a local variable in the task. When GC pressure rises, the instance becomes eligible for garbage collection.

`AzureBlobFileSystem` has a `finalize()` method — Java's deprecated destructor-like cleanup mechanism. The finalizer calls `close()`, which calls `shutdownNow()` on the internal thread pool that handles asynchronous write operations.

Here is the sequence that produces 0-byte files:

1. Task A creates a new `AzureBlobFileSystem` instance (uncached).
2. Task A starts writing a Parquet file via ABFS. The write is submitted to the thread pool.
3. GC runs. Task A's `AzureBlobFileSystem` is finalized. `close()` → `shutdownNow()` kills the thread pool.
4. The in-progress write is interrupted. The Parquet file is left at 0 bytes.
5. Delta's transaction log records the file as written. The commit succeeds. But the file is empty.

The fix was the opposite of what I expected: **re-enable the cache** — remove the cache-disable setting entirely. Hadoop's default behavior (caching enabled) is correct for this architecture:

```xml
<?xml version="1.0" encoding="UTF-8"?>
<?xml-stylesheet type="text/xsl" href="configuration.xsl"?>
<configuration>
    <!-- FileSystem cache is intentionally ENABLED (Hadoop default).

         With cache disabled, uncached AzureBlobFileSystem instances become eligible
         for garbage collection. The JVM GC then calls AzureBlobFileSystem.finalize()
         which invokes close() -> shutdownNow() on the BlockingThreadPoolExecutorService
         thread pool.  If a Delta/Parquet write is in progress, the thread pool
         termination causes 0-byte output files.

         With cache enabled, FileSystem instances live in a JVM-level static map and
         are never finalized by GC, so the write thread pool stays alive.

         In Spark Connect mode, client-side spark.stop() only releases the gRPC
         session — it does NOT call SparkContext.stop() or FileSystem.closeAll(),
         so the cached FileSystem is never poisoned between sessions. -->
</configuration>
```

The natural objection: "But you disabled the cache to prevent credential leakage! If the cache is enabled, won't session A's credentials bleed into session B?"

In standard Spark, yes. But in this architecture, credentials do not live in the FileSystem configuration. The credential provider is invoked on each filesystem access, always resolving the **current** user's credentials from Redis via the user_id tag. The in-memory cache inside each provider is keyed by user_id with a 30-second TTL — so User A and User B always resolve their own credentials, even when sharing the same cached `AzureBlobFileSystem` transport instance. Caching the transport is safe precisely because the identity travels separately.

> _Lesson: disabling caches for safety can create worse problems than what they prevent. When credentials are resolved dynamically per-user, the cache holds transport, not identity. Understand the full lifecycle — including garbage collection, finalizers, and thread pool ownership — before flipping defaults._

---

## The Credential Lifecycle: Encrypt, Route, Destroy

<div class="themed-svg">
<img class="svg-light" src="/images/blog/unified-query-engine/02-credential-lifecycle.svg" alt="The credential lifecycle in four phases. Phase 1, encrypted at rest: the user registers a client_secret, it is Fernet-encrypted in Python, and PostgreSQL stores it as encrypted_client_secret. Phase 2, query-time transit: the API decrypts the client_secret, gets an OAuth2 token from Azure AD (or S3 keys, or GCS JSON), re-encrypts it and increments ref_count in Redis. Phase 3, JVM consumption: the credential provider reads the user_id from the Hadoop configuration, the pure-Java FernetDecryptor decrypts the token, and the bearer token authenticates to storage. Phase 4, cleanup: ref_count is decremented per finished query, the key is deleted when it reaches zero, and a TTL expires it even if cleanup fails. The Redis hash spark:token:abc123:datalake01 holds token (Fernet-encrypted), expiry (epoch milliseconds) and ref_count (concurrent queries). The invariant: no plaintext credential ever persists in Redis. A marker on each step shows whether the credential is held encrypted or as plaintext only in the memory of the process using it: plaintext at registration, in the API's decrypt and OAuth2 steps, and inside the JVM after FernetDecryptor; encrypted in PostgreSQL, after re-encryption and when the provider reads it from Redis.">
<img class="svg-dark" src="/images/blog/unified-query-engine/02-credential-lifecycle-dark.svg" alt="The credential lifecycle in four phases. Phase 1, encrypted at rest: the user registers a client_secret, it is Fernet-encrypted in Python, and PostgreSQL stores it as encrypted_client_secret. Phase 2, query-time transit: the API decrypts the client_secret, gets an OAuth2 token from Azure AD (or S3 keys, or GCS JSON), re-encrypts it and increments ref_count in Redis. Phase 3, JVM consumption: the credential provider reads the user_id from the Hadoop configuration, the pure-Java FernetDecryptor decrypts the token, and the bearer token authenticates to storage. Phase 4, cleanup: ref_count is decremented per finished query, the key is deleted when it reaches zero, and a TTL expires it even if cleanup fails. The Redis hash spark:token:abc123:datalake01 holds token (Fernet-encrypted), expiry (epoch milliseconds) and ref_count (concurrent queries). The invariant: no plaintext credential ever persists in Redis. A marker on each step shows whether the credential is held encrypted or as plaintext only in the memory of the process using it: plaintext at registration, in the API's decrypt and OAuth2 steps, and inside the JVM after FernetDecryptor; encrypted in PostgreSQL, after re-encryption and when the provider reads it from Redis.">
</div>

Per-user credential isolation requires credentials to be encrypted at rest, isolated per-user at query time, and automatically cleaned up after execution. The system also handles concurrent queries — the same user might submit two simultaneous queries to the same storage account.

Every credential passes through four phases.

### Phase 1: Encrypted at Rest (PostgreSQL)

When a user registers a connection, the `client_secret` is Fernet-encrypted before it touches the database. The encryption service wraps Python's `cryptography.fernet.Fernet` using a 32-byte Fernet key (base64url-encoded as 44 characters): the first 16 bytes for HMAC-SHA256 signing, the last 16 for AES-128-CBC encryption. This key is distributed to all 16 containers via a mounted Docker secret — the API, Celery workers, and Spark JVMs all share the same key for encrypt/decrypt symmetry. Plaintext credentials never hit the database.

### Phase 2: Query-Time Transit (PostgreSQL → Redis)

When a query is submitted, the API layer decrypts the `client_secret` from PostgreSQL, acquires an OAuth token from Azure AD (or extracts S3 keys, or reads GCS service account JSON), re-encrypts the result with the same Fernet key, and stores it in Redis with a user-scoped key and reference counting.

The Redis key for user `abc123` accessing storage account `datalake01` becomes `spark:token:abc123:datalake01`. The hash contains three fields: `token` (Fernet-encrypted), `expiry` (plaintext epoch milliseconds), and `ref_count` (integer). Reference counting solves a specific problem: if user `abc123` submits two simultaneous queries to the same storage account, both queries need the credential alive. Each `store_token` call increments `ref_count`. Each cleanup decrements it. The key is only deleted when the last query finishes.

### Phase 3: JVM Consumption (Redis → Hadoop)

When the Spark query executes and the Hadoop FileSystem layer needs to authenticate, it calls the credential provider's `getAccessToken()`. The provider reads the `user_id` from the Hadoop Configuration (set by the session builder), constructs the user-scoped Redis key, reads the Fernet-encrypted token, decrypts it using a pure Java Fernet implementation, and returns the bearer token:

```java
@Override
public String getAccessToken() throws IOException {
    String userId = null;
    if (hadoopConf != null) {
        userId = hadoopConf.get("fs.redis.query.user.id");
    }
    if (userId == null || userId.isEmpty()) {
        try {
            userId = org.apache.spark.sql.SparkSession.active()
                        .conf().get("spark.query.user_id");
        } catch (Exception e) {
            // SparkSession.active() not available on executor — expected
        }
    }

    String prefix = (userId != null && !userId.isEmpty()) ? userId + ":" : "";
    String cacheKey = prefix + accountShortName;
    // ... read from Redis, decrypt with FernetDecryptor, return token
```

This is the identity boundary at the JVM layer: the provider does not have credentials — it has a user identity and a protocol for resolving credentials at access time. Azure, AWS, and GCS each expose a different Hadoop filesystem extension point — `CustomTokenProviderAdaptee` (ABFS, returns a bearer token), `AWSCredentialsProvider` (S3A, returns `BasicAWSCredentials`), and `AccessTokenProvider` (GCS, returns an `AccessToken` with expiry). All three follow the same pattern: read user_id → construct Redis key → check a thread-safe `ConcurrentHashMap` cache (keyed by user_id, 30-second TTL) → read from Redis → decrypt → return.

### Phase 4: Cleanup

After query execution, the worker decrements the reference count. If it reaches zero, the Redis key is deleted. Redis TTL provides a safety net — even if cleanup fails, credentials expire automatically.

```
PostgreSQL (Fernet) → API (decrypt) → Azure AD (OAuth) → Redis (Fernet)
  → JVM (FernetDecryptor) → cleanup (ref_count--, delete if 0)
```

At no point does a plaintext credential persist in Redis. The credential is encrypted before storage and decrypted only inside the JVM process that needs it.

> _Lesson: when building cross-runtime credential systems (Python + JVM), minimize the interface surface. Redis as a coordination bus — Python writes a hash with a known key schema, Java reads it — is the right abstraction. No RPC, no shared objects, no serialization formats. Just keys and values._

---

## Pure Java Fernet: When the Classloader Won't Let You Use a Library

The credential lifecycle has a dependency that was surprisingly hard to resolve: the JVM needs to decrypt Fernet tokens, which means the JVM needs a Fernet implementation. The obvious answer — add a Java crypto library dependency — runs into Spark's classloader hierarchy.

The credential providers (`RedisTokenProvider`, `RedisS3CredentialProvider`, `RedisGCSTokenProvider`) are instantiated by Hadoop filesystem drivers (`hadoop-azure`, `hadoop-aws`, `gcs-connector`). These drivers live on Spark's **system classloader** — baked into `/opt/spark/jars/`. The provider JAR must also be on the system classloader. If it depends on an external crypto library, that library must join the system classpath too — risking version conflicts with the dozens of libraries Spark already bundles.

I implemented Fernet decryption in pure Java using only JDK standard library classes: `javax.crypto.Cipher` (AES-128-CBC), `javax.crypto.Mac` (HMAC-SHA256), and `MessageDigest.isEqual` (constant-time comparison). Zero external dependencies.

```java
public class FernetDecryptor {
    private static final byte FERNET_VERSION = (byte) 0x80;
    private final byte[] signingKey;   // first 16 bytes of Fernet key
    private final byte[] encryptionKey; // last 16 bytes of Fernet key

    /**
     * Fernet token layout (after base64url decoding):
     *   Version (1B) + Timestamp (8B) + IV (16B)
     *   + Ciphertext (variable) + HMAC-SHA256 (32B)
     */
    public String decrypt(String fernetToken) throws Exception {
        byte[] data = Base64.getUrlDecoder().decode(fernetToken);

        // Split: payload = Version + Timestamp + IV + Ciphertext, then HMAC
        int payloadLen = data.length - 32; // 32 = HMAC size
        byte[] payload = Arrays.copyOfRange(data, 0, payloadLen);
        byte[] expectedHmac = Arrays.copyOfRange(data, payloadLen, data.length);

        // Verify HMAC-SHA256 (constant-time comparison)
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(signingKey, "HmacSHA256"));
        byte[] actualHmac = mac.doFinal(payload);
        if (!MessageDigest.isEqual(expectedHmac, actualHmac)) {
            throw new SecurityException("Fernet HMAC verification failed");
        }

        // Extract IV and ciphertext, decrypt AES-128-CBC
        byte[] iv = Arrays.copyOfRange(data, 9, 25);  // after version + timestamp
        byte[] ciphertext = Arrays.copyOfRange(data, 25, payloadLen);
        Cipher cipher = Cipher.getInstance("AES/CBC/PKCS5Padding");
        cipher.init(Cipher.DECRYPT_MODE,
                     new SecretKeySpec(encryptionKey, "AES"),
                     new IvParameterSpec(iv));
        return new String(cipher.doFinal(ciphertext), StandardCharsets.UTF_8);
    }
}
```

The implementation verifies the HMAC before decryption (authenticate-then-decrypt) and uses `MessageDigest.isEqual` for constant-time comparison to prevent timing attacks. It is fully compatible with Python's `cryptography.fernet.Fernet` — the same encrypted token produced in the API layer is decryptable in the JVM without any format translation.

The other classloader hazard: **Jedis** (the Redis client). The provider JAR needs Jedis to read from Redis, but Jedis might conflict with other Redis clients on Spark's classpath. Maven Shade with relocation solves this — all Jedis classes are relocated to `com.unifiedqueryengine.shaded.redis.clients` inside the provider JAR.

---

## The Operational Layer: Pools, Breakers, Spill, and the Custom Image

With credential isolation solved, the remaining challenge was keeping the engine alive under concurrent load. Four subsystems handle this:

### Pool Management

<div class="themed-svg">
<img class="svg-light" src="/images/blog/unified-query-engine/03-pool-management.svg" alt="Pool management. A query request from any user goes to round-robin selection, then a circuit check that skips to the next pool if a breaker is open, then an atomic Lua acquire with no TOCTOU race. In the example, Pool A has 2 of 10 slots in use, Pool B 6 of 10, and Pool C is at capacity; each pool runs 10 concurrent queries by default. If every pool is full, the request fails with PoolBusyError. When a query finishes, an atomic Lua release frees the slot. Routing state lives in Redis, and the pool list is a JSON environment variable, so going from 3 pools to 5 is a config change.">
<img class="svg-dark" src="/images/blog/unified-query-engine/03-pool-management-dark.svg" alt="Pool management. A query request from any user goes to round-robin selection, then a circuit check that skips to the next pool if a breaker is open, then an atomic Lua acquire with no TOCTOU race. In the example, Pool A has 2 of 10 slots in use, Pool B 6 of 10, and Pool C is at capacity; each pool runs 10 concurrent queries by default. If every pool is full, the request fails with PoolBusyError. When a query finishes, an atomic Lua release frees the slot. Routing state lives in Redis, and the pool list is a JSON environment variable, so going from 3 pools to 5 is a config change.">
</div>

Three Spark pools shared across all users — not per-tenant pools. Because credential isolation happens at the session level, pools are fungible. Pool allocation uses Redis Lua scripts for atomic acquire/release (no TOCTOU race), and round-robin selection skips pools whose circuit breakers are open. The pool list is configurable via a JSON environment variable — scaling from 3 pools to 5 is a config change.

### Circuit Breaker

<div class="themed-svg">
<img class="svg-light" src="/images/blog/unified-query-engine/04-circuit-breaker.svg" alt="The circuit breaker. An error goes to an error classifier. A SparkApplicationError, a user error such as bad SQL, a missing table or a type error, is returned to the user and the pool stays healthy. A SparkConnectionError, an infrastructure failure such as gRPC UNAVAILABLE, a broken pipe or a DNS failure, counts toward the per-pool state machine in Redis. With the defaults, CLOSED goes to OPEN after 5 consecutive connection failures; OPEN rejects all queries and goes to HALF_OPEN after a 30-second cooldown; HALF_OPEN probes with one query, returning to CLOSED on one success or to OPEN on one failure. One worker's failure stops every worker routing to that pool. The state is kept in a Redis hash, circuit:{pool}, with fields state, failure_count and opened_at.">
<img class="svg-dark" src="/images/blog/unified-query-engine/04-circuit-breaker-dark.svg" alt="The circuit breaker. An error goes to an error classifier. A SparkApplicationError, a user error such as bad SQL, a missing table or a type error, is returned to the user and the pool stays healthy. A SparkConnectionError, an infrastructure failure such as gRPC UNAVAILABLE, a broken pipe or a DNS failure, counts toward the per-pool state machine in Redis. With the defaults, CLOSED goes to OPEN after 5 consecutive connection failures; OPEN rejects all queries and goes to HALF_OPEN after a 30-second cooldown; HALF_OPEN probes with one query, returning to CLOSED on one success or to OPEN on one failure. One worker's failure stops every worker routing to that pool. The state is kept in a Redis hash, circuit:{pool}, with fields state, failure_count and opened_at.">
</div>

The critical design decision: not all errors are equal. Bad SQL should not take a pool out of rotation. The error classifier distinguishes `SparkConnectionError` (trips the breaker — gRPC UNAVAILABLE, broken pipe, DNS resolution failure) from `SparkApplicationError` (returned to user, pool stays healthy). The state machine is standard (CLOSED → OPEN → HALF_OPEN → CLOSED), with all state in Redis so failures detected by one worker immediately prevent all workers from routing to the same pool.

### Delta Spill

<div class="themed-svg">
<img class="svg-light" src="/images/blog/unified-query-engine/05-delta-spill.svg" alt="Delta spill for large results. A query submitted through Spark Connect collects 100,001 rows, one past the limit. If there are 100K rows or fewer, all rows return straight to the browser. If more, the spill path runs in the background: a 100K-row preview is shown with a notice that the full export is available, ref_count is incremented to keep the credentials alive, a preflight creates and deletes a .write_test file, and a Celery worker does a Delta overwrite with the user's credentials. The Delta table lands in the user's own ADLS, S3 or GCS path, inside the user's governance boundary. Pages are served by a PyArrow streaming read without Spark, and ref_count is decremented to delete the credentials when the last page is served. The data never leaves the user's governance boundary.">
<img class="svg-dark" src="/images/blog/unified-query-engine/05-delta-spill-dark.svg" alt="Delta spill for large results. A query submitted through Spark Connect collects 100,001 rows, one past the limit. If there are 100K rows or fewer, all rows return straight to the browser. If more, the spill path runs in the background: a 100K-row preview is shown with a notice that the full export is available, ref_count is incremented to keep the credentials alive, a preflight creates and deletes a .write_test file, and a Celery worker does a Delta overwrite with the user's credentials. The Delta table lands in the user's own ADLS, S3 or GCS path, inside the user's governance boundary. Pages are served by a PyArrow streaming read without Spark, and ref_count is decremented to delete the credentials when the last page is served. The data never leaves the user's governance boundary.">
</div>

Spark Connect streams results via Arrow batches, but materializing the full result set in the Connect server's memory for large queries causes OOM. The system returns inline results up to 100K rows, then dispatches a background Celery task for full Delta spill. The spill goes to **the user's own storage** — the data never leaves the user's governance boundary. Credential ref counts keep creds alive for the background job. A preflight write test creates and deletes a `.write_test` file before dispatching — if the user's credentials lack write permissions, the error surfaces immediately.

### The Custom Spark Image and the Databricks Quoting Bug

Every connector issue — Fernet classloader conflicts, credential provider co-location, Delta's `SerializedLambda ClassCastException` on executors — has the same root cause: Spark's classloader hierarchy splits JARs between the system classloader (`/opt/spark/jars/`) and a child classloader (`--packages` at runtime). The solution: a custom Spark Docker image that bakes every JAR — Delta, hadoop-azure, GCS connector, hadoop-aws, all JDBC drivers, Spark Connect dependencies, and the custom credential providers — into `/opt/spark/jars/`. Same classloader. No `--packages` at runtime.

One JDBC surprise: querying Databricks returned column *names* as data values in every row. Spark's default JDBC dialect quotes identifiers with double quotes, which Databricks interprets as string literals. A small custom dialect using backticks, registered via SparkPlugin at initialization, fixed it — a reminder that a query returning the right number of rows can still return completely wrong data.

---

## Natural Language SQL: From Prompt to Approved Query

<div class="themed-svg">
<img class="svg-light" src="/images/blog/unified-query-engine/06-ai-sql-pipeline.svg" alt="The natural language SQL pipeline. A prompt such as show me top customers by revenue last quarter goes through three stages. One, rank tables locally: the user's explored tables are represented as table name and columns; if there are more than 30, ONNX embeddings from bge-small-en-v1.5 (about 130 MB) rank them by cosine similarity and the top 30 are kept, otherwise all are sent, with zero external calls. Two, generate with bring-your-own-key: the user's own API key is Fernet-decrypted and then discarded, a system prompt carries CREATE TABLE DDL and Spark SQL rules, and Claude runs at temperature 0.0 and returns JSON; usage is billed to the user's account. Three, human in the loop: the JSON holds sql, explanation and a confidence from 0.0 to 1.0, colour-coded green at 0.8 or above, amber at 0.5 or above and red below 0.5; the user reviews and edits in a Monaco editor, and the AI never executes on its own. Approve and Run sends the SQL into the same execution pipeline as hand-written SQL: pools, credential resolution, circuit breaker and Delta spill. Rate limit: 20 AI requests per minute per user.">
<img class="svg-dark" src="/images/blog/unified-query-engine/06-ai-sql-pipeline-dark.svg" alt="The natural language SQL pipeline. A prompt such as show me top customers by revenue last quarter goes through three stages. One, rank tables locally: the user's explored tables are represented as table name and columns; if there are more than 30, ONNX embeddings from bge-small-en-v1.5 (about 130 MB) rank them by cosine similarity and the top 30 are kept, otherwise all are sent, with zero external calls. Two, generate with bring-your-own-key: the user's own API key is Fernet-decrypted and then discarded, a system prompt carries CREATE TABLE DDL and Spark SQL rules, and Claude runs at temperature 0.0 and returns JSON; usage is billed to the user's account. Three, human in the loop: the JSON holds sql, explanation and a confidence from 0.0 to 1.0, colour-coded green at 0.8 or above, amber at 0.5 or above and red below 0.5; the user reviews and edits in a Monaco editor, and the AI never executes on its own. Approve and Run sends the SQL into the same execution pipeline as hand-written SQL: pools, credential resolution, circuit breaker and Delta spill. Rate limit: 20 AI requests per minute per user.">
</div>

The query engine supports natural language SQL generation — a user types "show me top customers by revenue last quarter" and gets executable Spark SQL. The implementation is worth walking through because it shows how Identity-Split applies beyond storage credentials and how to build an AI feature that respects multi-tenancy.

### Bring Your Own Key

The platform holds no shared AI key. Each user stores their own Anthropic API key as a connection — same Fernet encryption, same `encrypted_client_secret` column, same per-user isolation as every other credential in the system. When a natural language query is submitted, the API decrypts the user's key from PostgreSQL, calls Claude, and discards the key. Each user's Claude usage is billed to their own Anthropic account. Zero AI cost exposure for the platform.

This is the BYOK (Bring Your Own Key) model, and it falls out naturally from Identity-Split: when the architecture already separates per-user credentials from platform identity, treating an AI API key as just another credential requires no new infrastructure.

### Semantic Table Ranking with Local Embeddings

A user might have 80 explored tables across 6 data sources. Injecting all 80 schemas into Claude's context window wastes tokens and dilutes relevance. The system uses a local ONNX embedding model — BAAI/bge-small-en-v1.5 (~130 MB, lazy-loaded on first use) — to rank tables by semantic similarity to the user's natural language prompt. Zero external API calls for ranking.

```python
def _cosine_similarity(prompt_vec: np.ndarray, table_vecs: np.ndarray) -> np.ndarray:
    """Cosine similarity between a single prompt vector and a matrix of table vectors."""
    norm_p = np.linalg.norm(prompt_vec)
    norm_t = np.linalg.norm(table_vecs, axis=1)
    denom = norm_p * norm_t
    denom = np.where(denom == 0, 1e-8, denom)
    return np.dot(table_vecs, prompt_vec) / denom
```

Each table is represented as `"TableName: col1, col2, col3"` — the table name carries the primary semantic signal, with column names providing disambiguation. The prompt and all table representations are embedded in a single batched call, ranked by cosine similarity, and the top 30 are selected. If the user has 30 or fewer tables, the ranking step is skipped entirely — all schemas go directly to Claude.

### System Prompt Construction

The selected table schemas are injected into Claude's system prompt as `CREATE TABLE` DDL — a format LLMs handle reliably:

```python
def _build_system_prompt(schema_context: list[TableSchemaInfo]) -> str:
    lines = [
        "You are an expert SQL analyst. Generate a Spark SQL query "
        "based on the user's request.",
        "The user has the following tables available:",
        "",
    ]
    for table in schema_context:
        cols = ", ".join(f"{c.name} {c.data_type}" for c in table.columns)
        lines.append(f"CREATE TABLE {table.table_name} ({cols});")
        lines.append(f"-- Source: {table.source_type}")
        lines.append("")

    lines.extend([
        "Rules:",
        "- Return ONLY valid Spark SQL.",
        "- Use the exact table and column names from the schema above.",
        "- Do NOT use databases or schema prefixes — just the table name.",
        "- If the user's request is ambiguous, make reasonable assumptions.",
        "",
        'Respond with a JSON object: '
        '{"sql": "...", "explanation": "...", "confidence": 0.0-1.0}',
    ])
    return "\n".join(lines)
```

Claude returns a JSON object with three fields: the generated SQL, a plain-English explanation of what the query does, and a confidence score between 0.0 and 1.0. The system clamps the confidence to a valid range and uses `temperature=0.0` for deterministic output.

### Human-in-the-Loop: Review, Edit, Approve

The AI never executes SQL autonomously. The generated SQL, explanation, and confidence score are displayed to the user in a review interface. The confidence is color-coded — green (≥0.8), amber (≥0.5), red (<0.5) — so the user immediately knows how much trust to place in the result.

The user can edit the generated SQL in a Monaco editor, modify it freely, and then explicitly click "Approve & Run." At that point, the approved SQL enters the exact same execution pipeline as hand-written SQL — same pool allocation, same credential resolution, same circuit breaker, same Delta spill. The AI is a second interface to the same engine, not a separate system.

A per-user rate limiter (20 requests/minute, Redis sliding window) prevents abuse — important when API costs are borne by the user's own key.

> _Lesson: BYOK is the natural model for AI features in multi-tenant systems. When Identity-Split already separates per-user credentials from platform identity, treating an AI API key as just another credential requires zero new infrastructure. The same Fernet encryption, the same per-user storage, the same cleanup lifecycle._

---

## Identity-Split Beyond Storage: Native OIDC Pass-Through

The AI feature demonstrates Identity-Split extending to API keys. But the architecture supports a more powerful extension to storage credentials themselves.

The current system requires users to register service principals. This already separates compute identity from data identity. But the architecture supports a stronger form: **native OIDC pass-through**, where the user's corporate login token becomes the data access credential itself.

When a user logs in via their organization's identity provider — Azure AD, Google Workspace, or any OIDC-compliant IdP — the API layer exchanges their login token for a storage-scoped token: Azure's [OBO flow](https://learn.microsoft.com/en-us/entra/identity-platform/v2-oauth2-on-behalf-of-flow) for ADLS, STS `AssumeRoleWithWebIdentity` for S3, Google's Security Token Service for GCS. The resulting token is Fernet-encrypted and stored in Redis with the same key schema.

The JVM credential providers require no changes because they are **token-agnostic by design**. The `getAccessToken()` method returns a bearer token string. Whether that token came from a service principal OAuth flow or an OBO exchange is invisible to the provider — it decrypts and returns whatever Redis contains. This is not an accident. The interface was designed to accept any bearer token regardless of how it was obtained.

What this unlocks: the storage layer's audit log shows `jane@company.com`, not a service principal. The organization's native access policies (Azure Conditional Access, AWS IAM identity conditions) apply without replication. Zero credential registration — the user logs in and queries. No secrets at rest. OIDC flows include refresh tokens by design, solving the token refresh limitation in the service principal model.

No existing federated query engine — Trino, Dremio, Starburst, or Databricks Lakehouse Federation — ships native OIDC pass-through in federated query mode. They handle authentication at the platform layer and use shared service principals for data access. This is where the industry needs to move: per-user identity flowing from the browser to the storage layer, with the query engine as a transparent credential router rather than an identity proxy.

---

## Tradeoffs and What This Proves

This architecture has real costs. The Redis credential bus is a single point of failure for credential resolution — if Redis is down, no query can authenticate. The Fernet key shared across all containers means a compromised key exposes all encrypted credentials until rotated. The 30-second TTL cache on credential providers adds up to 30 seconds of latency on the first filesystem access per user per session. And the shared SparkContext means a pathological query that leaks memory or thread pool resources affects all users on that pool — true process-level isolation would require per-session JVMs, which are too slow and expensive for interactive use.

These are acceptable tradeoffs for the problem being solved. Redis can be clustered. The Fernet key can be rotated with a rolling restart. The 30-second cache amortizes across filesystem operations within a query. And circuit breakers route around degraded pools. The costs are operational. The alternative — shared service principals — has structural costs that cannot be mitigated operationally: you cannot add per-user audit trails to a shared credential after the fact.

Two lessons from the build:

1. **Spark Connect is more capable than the docs suggest, but the docs do not cover what matters.** The documentation covers the client-server protocol. It does not cover shared SparkContext, FileSystem caching, or classloader topology for multi-tenant deployments. These are discovered by building.

2. **The hardest bugs come from infrastructure interactions, not business logic.** GC finalization killing write thread pools. JDBC dialects turning column names into string literals. Classloader topology preventing crypto library usage. These do not show up in unit tests or design documents. They show up during concurrent load testing.

---

Jane from Finance can now JOIN her ADLS customer table with BigQuery transactions and Snowflake enrichment data — authenticating as herself, not as the platform. The audit trail at the storage layer shows her identity. Her credentials are encrypted in transit, scoped to her session, and destroyed after the query completes.

If your federated query engine authenticates to data sources using shared service principals, audit your audit trail. Check what the storage layer's native log actually records. If every cross-source query shows up as the same service account — regardless of which human submitted it — you have conflated compute identity and data identity. They should be separate.
