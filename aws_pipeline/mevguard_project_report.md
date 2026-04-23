# MEVGuard — DeFi Attack Early Warning System
**Engineering Case Study & Technical Report**

---

## 1. Introduction

As the Decentralized Finance (DeFi) ecosystem expands, it has become a prime target for sophisticated exploits, including flash loan attacks, Oracle manipulations, and malicious Miner Extractable Value (MEV) strategies (e.g., front-running or sandwich attacks). The speed at which these attacks happen often leaves protocols and liquidity providers defenseless, as exploits drain millions in a matter of seconds.

**MEVGuard** is engineered to solve to this problem. It acts as an AI-powered Early Warning System that monitors the mempool and on-chain activity in real-time, detecting high-risk, anomalous liquidity movements before they finalize into catastrophic exploits.

Rather than trying to build a fully enclosed smart contract logic that inherently lacks processing metadata power, MEVGuard relies on a robust Hybrid Architecture: leveraging a high-performance Python ML-backend for real-time anomaly detection, a React frontend for security monitoring, and an Ethereum Smart Contract for immutable alert tracking.

---

## 2. Project Architecture

MEVGuard operates on a hybrid Web2/Web3 architecture, bridging the gap between heavy computational models and immutable decentralized ledgers. 

### Folder Structure
The repository is modularly divided into three distinct services:
- `/frontend`: The interactive React + Vite UI dashboard.
- `/defibackend`: The core FastAPI processing engine, integrating Machine Learning inference, PostgreSQL database ops, and blockchain interaction.
- `/contracts`: The Hardhat environment containing Solidity smart contracts deployed on the Ethereum Sepolia Testnet.

### High-Level Interaction Flow
1. **User Interaction**: Users authenticate via the React frontend using a Web3 Wallet (MetaMask). 
2. **Analysis Loop**: The FastAPI backend contains a background simulator loop matching real-time configurations identifying high-risk criteria based on a deployed Isolation Forest model. 
3. **Immutability Layer**: When critical risk is observed, the API issues an on-chain alert via the `AlertRegistry.sol` to preserve an immutable log of the malicious attempt.

---

## 3. Frontend Implementation

### Tech Stack and Approach
Built using **React18** and **Vite** for rapid bundling, the frontend dashboard allows analysts to track simulations and active alerts. The styling relies on **Tailwind CSS**.

### API Layer Integration
The API logic is cleanly extracted into `src/lib/api.js`. It utilizes relative Fetch requests wrapped with robust error handling. 
```javascript
const BASE_URL = import.meta.env.VITE_API_URL;

async function apiRequest(path, options = {}) {
  const res = await fetch(`${BASE_URL}/api/v1${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  // ... Error handling & JSON parsing
}
```
Environment handling relies on `VITE_API_URL`. During our production migration, using a hardcoded `http://localhost:8000` resulted in `ERR_CONNECTION_REFUSED` once the frontend was hosted on Amplify because the client's browser couldn't route to the AWS EC2 instance. This was corrected by mapping `VITE_API_URL` to our EC2 public IP.

### Wallet Authentication
The application leverages a cryptographic **Nonce-based Challenge/Response** authentication to ensure only verified wallet owners access critical data without relying on insecure password managers.

---

## 4. Backend Implementation

### Core Framework
The backend operates on **FastAPI** leveraging Uvicorn, prioritizing high async throughput. The configuration utilizes `Pydantic` for strict request/response data typing (`PredictRequest`, `PredictResponse`). 

### The Authentication Flow (`/auth/nonce` & `/auth/verify`)
Found in `app/auth/wallet.py`:
1. **Nonce Generation**: When a wallet connects, the backend generates a random hex nonce `secrets.token_hex(16)` stored in memory.
2. **Signature Verification**: The user signs the nonce via MetaMask. The backend utilizes `eth_account.messages.encode_defunct` and `Web3().eth.account.recover_message` to guarantee the signature perfectly matches the wallet address.
3. **JWT Return**: If verified, a short-lived JWT token is returned to access protected routes.

### Prediction API (`/predict`, `/alerts`, `/simulator`)
The architecture smartly abstracts ML prediction from HTTP routing (`app/api/predict.py`).
- **Inference**: Handled by an `InferenceService` (utilizing a pickled `IsolationForest` estimator and `StandardScaler`).
- **Scoring**: `ScoringService` extrapolates raw logic into a `RiskLevel` (e.g., Critical, High).
- **Background Tasks**: FastAPI's `BackgroundTasks` ensures that DB storage (via `DatabaseService`), Telegram notifications, and Smart Contract alert registration (`alert_registry.create_alert()`) don't block the API response time.

```python
# From /predict endpoint
risk_score = inference_service.run_inference(request)
risk_level = scoring_service.classify_risk_level(risk_score)

if is_alert and risk_level in [RiskLevel.HIGH, RiskLevel.CRITICAL]:
    background_tasks.add_task(
        alert_registry.create_alert,
        wallet_address=request.wallet_address,
        risk_score=risk_score,
        tx_hash=request.tx_hash
    )
```

---

## 5. Smart Contracts

The Web3 component is written in **Solidity (^0.8.20)** and deployed using Hardhat.

### `AlertRegistry.sol`
Serves as an immutable ledger containing transaction metadata deemed malicious. 
- **Core Functionality**: The `createAlert` method takes in a `bytes32 _txHash` and `uint8 _riskScore`. 
- **Security**: Contains a `mapping(bytes32 => bool) public isFlagged` to prevent double-flagging replay attacks. It strictly acts as a data sink for the ML algorithm. Verification is restricted via the `onlyOwner` modifier. 

**Deployment**: 
Contracts are deployed to the Ethereum Sepolia Testnet utilizing an Alchemy RPC provider and Etherscan verification directly mapped from `contracts/.env`. The backend accesses this via the `ALERT_REGISTRY_CONTRACT` threshold variable.

---

## 6. AWS Deployment Pipeline

Moving from local development to production required orchestrating several AWS services.

### Frontend: AWS Amplify
- **Why Amplify:** Native GitHub integration handles CI/CD effortlessly. 
- **Setup:** Directed to root `/frontend` with an `amplify.yml` build structure triggering `npm install --legacy-peer-deps` and `npm run build`. 
- **Environment Targeting:** Variables like `VITE_API_URL` were configured natively within the Amplify Advanced Settings preventing the hardcoded leakage of IPs inside the repository.

### Backend: AWS EC2 (Dockerized)
- **Why EC2 over App Runner:** A restrictive AWS account limit originally stalled AWS App Runner deployment. Utilizing an Ubuntu `t2.micro` permitted immediate operation within the Free Tier.
- **Docker Strategy:** We built the FastAPI environment via `Dockerfile` and hosted the artifact on **Amazon ECR**. The EC2 instance securely pulls the image after adopting an `ec2-ecr-readonly-role` IAM structure. 
- **Runtime:** `docker run -d --restart always -p 8000:8000 --env-file ~/mevguard.env` encapsulates secrets, ensuring parameters like Postgres Database URIs and Alchemy RPC URLs stay out of history logs.

### Database: Amazon RDS
- Replaced the file-based SQLite database with a managed **RDS PostgreSQL** instance guaranteeing persistency beyond container lifecycles.

### Domain & DNS (GoDaddy + Route53 + ACM)
- Configured GoDaddy domain mapping with **Route53**. 
- Utilized **AWS Certificate Manager (ACM)** for SSL, injecting via CNAME validation. 
- Mapped `<domain.com>` to the Amplify CloudFront distribution and `api.<domain>.com` mapping utilizing Nginx + Certbot on the EC2 instance ensuring full HTTPS compliancy.

---

## 7. Challenges Faced & Overcome

### 1. Database Connection Timeout via Docker
**Issue**: Backend container consistently crashed silently; logs showed Python Pydantic warnings but refused connection to RDS.
**Root Cause**: The AWS EC2 Security Group was not integrated with the RDS VPC.
**Fix**: Added an Inbound TCP rule on Port 5432 in the RDS Security Group pointing explicitly to the EC2 security group ID. Verified via `nc -zv`.

### 2. Pydantic Case Sensitivity Environment Errors
**Issue**: Missing environment variables causing silent ML crash.
**Root Cause**: The FastAPI `Settings` configuration utilized `case_sensitive = True`. Variables inside the `.env` were written via bash without explicit tracking format, leading to mismatched variables (`ETHERSCAN_API_KEY` failure).
**Fix**: Transitioned variable parsing via a targeted `--env-file ~/mevguard.env` docker map to ensure Docker bridged the arguments universally correctly. 

### 3. Mixed Content Policy (HTTPS vs HTTP)
**Issue**: Web3 Metamask requests failing in production `index.js Error: API request failed`.
**Root Cause**: AWS Amplify inherently hosts the frontend via HTTPS. The frontend tried to call `http://15.206...` unencrypted. Modern browsers completely block outbound HTTP requests generated from HTTPS domains. 
**Fix**: Orchestrated an Nginx reverse proxy on EC2 utilizing Let's Encrypt (Certbot) routing `https://api.mevguard...` onto the localhost:8000 boundary.

### 4. Amplify React-IS Build Errors
**Issue**: Random component library failures regarding nested modules during Amplify spinup.
**Root Cause**: NPM resolution faults over deeply branched node modules inside Vite workflows natively tracking Vite 7.
**Fix**: Adjusted the `amplify.yml` command to utilize `npm install --legacy-peer-deps` overriding strict tree-merging conflicts.

---

## 8. Real-World Execution Flow

1. **Detection**: `defibackend` simulates mempool ingestion (`simulator_loop`). 
2. **Analysis**: Transaction object is parsed through `prediction.py` and routed to the pickled Isolation Forest `models/isolation_forest.pkl`.
3. **Scoring**: If outlier anomalies identify the Tx in the top 2% variance (`RISK_THRESHOLD_PERCENTILE: 98.0`), `is_alert` goes True.
4. **Action**: 
   - Row emitted in the PostgreSQL `alerts` table.
   - Smart Contract logic fires targeting the Sepolia Testnet.
   - Telegram Bot dispatches synchronous JSON payload.
5. **Dashboard Reflection**: Frontend fetches updated states scaling Recharts graphs via `batchPredict` metrics rendering immediate protocol defense states.

---

## 9. AWS Value Proposition

- **AWS Amplify**: Completely abstracted the Webpack/Vite deployment allowing pure `git push` methodologies without messing with static AWS S3 buckets + Invalidations.
- **Amazon EC2**: Prevented local dependency hell. Running Linux allowed raw manipulation over Docker limits ensuring exact package matching with the ML model generation parameters natively.
- **Amazon ECR**: Container registries prevented server-to-server source zips acting as a professional, immutable timeline of backend versions preventing broken builds.

---

## 10. Lessons Learned

- **Decoupled Configuration**: Managing environment parameters locally vs AWS requires strict synchronization. Bounding them under `BaseSettings` validation inside FastAPI prevents obscure runtime errors.
- **Networking Modularity**: Database and Docker Networking function vastly differently than local loopbacks. Subnet isolation, VPC mapping, and explicit Security Group allowances are fundamentally essential.
- **HTTPS is Mandatory**: Relying on HTTP limits browser capabilities natively (Camera, Wallet injections). Bridging domains with SSL must occur at the infrastructure layer immediately, not as an afterthought.

---

## 11. Future Improvements

1. **Transition to ECS/Fargate**: As traffic scales, moving from custom EC2 Docker management into AWS ECS allows serverless scaling of containers handling intense machine learning spikes during high gas moments.
2. **WebSockets for Immediate Streaming**: Refactoring the React interface to depend entirely on `ws://` connections natively updating UI interfaces bypassing long-polling bottlenecks.
3. **Expanded Smart Contract Controls**: Allow `AlertRegistry` to possess functionality enabling MEV relayer stalling, temporarily pausing DeFi asset withdrawal limits algorithmically upon ML threshold trigger.
