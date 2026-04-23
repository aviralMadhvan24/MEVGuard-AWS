# MEVGuard — Enterprise AWS-Native Architecture

To evolve MEVGuard from a demonstration project (running a background simulator loop inside FastAPI) to a fully production-ready, enterprise-grade AWS architecture, we must decouple the ingestion, processing, machine learning, and frontend layers. 

This architecture allows the system to handle thousands of transactions per second (TPS) from the Ethereum mempool without crashing the API backend.

---

## 1. 📥 Data Ingestion Layer (Replacing the Simulator)

In the current setup, `simulator_loop` automatically generates or fetches fake transactions in Python. In the enterprise AWS setup:

### Amazon Kinesis Data Streams (or AWS MSK - Managed Kafka)
* **What it does:** Acts as a high-throughput pipe for real-time data.
* **How it works:** A lightweight producer (e.g., an AWS Lambda function or a small container) listens to **Alchemy/Infura WebSockets** (or a dedicated Ethereum Node on EC2) for raw mempool transactions. It pushes every single pending transaction payload into the Kinesis Stream.
* **Why:** Kinesis can ingest millions of events per second dynamically. If the backend fails, Kinesis buffers the data for up to 365 days, ensuring no malicious transaction is missed.

---

## 2. ⚡ Real-Time Stream Processing

### AWS Lambda (Event-Driven Processing)
* **What it does:** Consumes data from the Kinesis Stream the millisecond it arrives.
* **How it works:** Replaces the data pipeline logic in Python. The Lambda extracts features (e.g., wallet volume, gas limit, function signature) from the raw transaction JSON.
* **Why:** Serverless and scales perfectly. If 10 transactions arrive, 10 Lambdas spin up. If 10,000 arrive during a market crash, AWS spins up 10,000 Lambdas instantly.

---

## 3. 🧠 Machine Learning Layer

In the current setup, FastAPI loads a pickled `isolation_forest.pkl` into its RAM. This is bad for scaling.

### Amazon SageMaker Endpoints
* **What it does:** Hosts the Machine Learning model (`IsolationForest`) as an independent, highly scalable API.
* **How it works:** The AWS Lambda (from step 2) takes the extracted transaction features and sends a secure request to the SageMaker endpoint. SageMaker returns a `risk_score` in milliseconds.
* **Why:** You can retrain models directly in SageMaker and deploy new versions without taking down the FastAPI web service.

---

## 4. 🗄️ Database & Storage Layer

### Amazon DynamoDB (NoSQL for Fast Reads) or RDS (PostgreSQL)
* **How it works:** Once Lambda gets a high `risk_score` from SageMaker, it writes the Alert immediately to DynamoDB (measured in single-digit millisecond latency) or RDS.

### Amazon S3 + AWS Athena (Data Lake / History)
* **How it works:** AWS Kinesis Firehose automatically saves every single transaction (safe or malicious) into an S3 Bucket. Data Scientists can query this raw data using AWS Athena to train better versions of the MEVGuard ML models later.

---

## 5. 🚨 Action & Notification Layer

### Amazon SNS & SQS (Pub/Sub Notifications)
* **What it does:** Replaces the direct Telegram API call in the backend. 
* **How it works:** When a high-risk alert is saved, Lambda publishes an event to Amazon SNS (Simple Notification Service). SNS then fans out the message to multiple subscribers:
   - A Telegram webhook Lambda
   - Email alerts to security admins
   - An SQS queue that an automated smart contract relayer listens to

---

## 6. 🌐 The Backend Interface (API)

The FastAPI server no longer does heavy lifting. It only serves the React Frontend.

### Amazon ECS (Fargate) + Application Load Balancer
* **What it does:** Hosts FastAPI in serverless Docker containers.
* **How it works:** The frontend queries this API for the dashboard graphs. The API simply reads the structured alerts and metrics from RDS/DynamoDB. 
* **Why:** By separating the heavy transaction ingestion from the web API, users loading the dashboard will never experience lag, even if 50,000 transactions are currently being analyzed by Kinesis/SageMaker.

---

## Complete Enterprise Workflow Diagram

```text
               (1) Mempool Stream
Alchemy Webhook ─────────────────▶ AWS API Gateway 
                                         │
                                         ▼
                           (2) Amazon Kinesis Data Stream
                                         │
                                         ▼
                                AWS Lambda (Consumer)
                                  │             │
                    (3) ML Request│             │(5) Save Alert
                                  ▼             ▼
                        Amazon SageMaker     Amazon RDS / DynamoDB
                           (ML Endpoint)           ▲
                                                   │
                                                   │ (6) Fetch Data for UI
                                                   │
                           Amazon ECS (Fargate) ───┘
                            (FastAPI Web API)
                                   ▲
                                   │
                             AWS CloudFront
                            (React Frontend)
```

## Summary for your Case Study:
To claim "Full AWS Native" integration, you would state the roadmap: **"Moving from a monolithic asynchronous simulation loop into an event-driven AWS streaming architecture utilizing Kinesis for ingestion and SageMaker for anomaly inference."**
