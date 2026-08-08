# 🏭 FactoryPulse - Industrial Predictive Maintenance Dashboard

FactoryPulse is an enterprise-grade Industrial Predictive Maintenance and Telemetry Dashboard designed for continuous machine health profiling, failure probability forecasting, and real-time operational logging. 

It processes the **Microsoft Azure Predictive Maintenance Dataset (PdM)** and provides an interactive interface for factory operators and reliability engineers to monitor assets, track telemetry, analyze anomalies, and manage maintenance interventions.

---

## 🏗️ System Architecture

The application is structured as a monorepo consisting of three main modules and a shared data layer:

```mermaid
graph TD
    Data[Raw Data / CSVs] -->|Extract| ETL[Python ETL Pipeline: /etl]
    ETL -->|Standardize, Validate, Score| Cleaned[Cleaned Datasets / Reports]
    Cleaned -->|Import Scripts| DB[(PostgreSQL Database)]
    DB <--->|Express API| BE[NodeJS Backend: /backend]
    BE <--->|REST API / Axios| FE[React + Vite Frontend: /frontend]
    FE -->|Operator UI| User[Reliability Engineers & Operators]
```

* **[ETL Pipeline (etl/)](file:///c:/Users/hp/Desktop/Factory-Pulse/etl)**: Standalone Python package for data cleaning, statistical analysis, outlier filtering, business KPI calculations, and statistical anomaly detection (Z-Scores & IQRs).
* **[Backend Server (backend/)](file:///c:/Users/hp/Desktop/Factory-Pulse/backend)**: Express.js REST API using PostgreSQL for storing historical telemetry, system configuration thresholds, user authentication, and manual operation logs.
* **[Frontend Client (frontend/)](file:///c:/Users/hp/Desktop/Factory-Pulse/frontend)**: A rich React dashboard using Vite, custom telemetry history charts, asset health gauges, priority sorting, and operations management.

---

## 📂 Project Directory Structure

Below is the high-level layout of the FactoryPulse workspace:

* 📂 **[etl/](file:///c:/Users/hp/Desktop/Factory-Pulse/etl)**: Python data cleaning, validation, and analytics pipeline.
  * 📄 **[requirements.txt](file:///c:/Users/hp/Desktop/Factory-Pulse/etl/requirements.txt)**: Python package requirements.
  * 📄 **[main.py](file:///c:/Users/hp/Desktop/Factory-Pulse/etl/main.py)**: Pipeline entrypoint.
* 📂 **[backend/](file:///c:/Users/hp/Desktop/Factory-Pulse/backend)**: Express API & PostgreSQL database layer.
  * 📂 **[database/](file:///c:/Users/hp/Desktop/Factory-Pulse/backend/database)**: Schema definition (`schema.sql`), seed fixtures (`seed.sql`), and raw telemetry CSV dataset.
  * 📂 **[src/](file:///c:/Users/hp/Desktop/Factory-Pulse/backend/src)**: Server source code (routes, controllers, models, and import utilities).
* 📂 **[frontend/](file:///c:/Users/hp/Desktop/Factory-Pulse/frontend)**: Vite + React SPA.
  * 📂 **[src/pages/](file:///c:/Users/hp/Desktop/Factory-Pulse/frontend/src/pages)**: Main dashboard view panels, settings, logging portals, and user sign-in interfaces.
* 📂 **[docs/](file:///c:/Users/hp/Desktop/Factory-Pulse/docs)**: Architectural guidelines, migration plans, and API blueprints.

---

## ⚙️ Quick Start and Setup Instructions

### 📋 Prerequisites
Ensure you have the following installed on your system:
- **Node.js** (v18 or higher)
- **Python** (v3.8 or higher)
- **PostgreSQL** database server

---

### 1. 🗄️ Database Setup & Ingestion
Create a new PostgreSQL database instance named `factory_pulse`.

1. Navigate to the **[backend](file:///c:/Users/hp/Desktop/Factory-Pulse/backend)** directory:
   ```bash
   cd backend
   ```
2. Copy the sample environment file and configure your database credentials:
   ```bash
   copy .env.example .env
   ```
   Modify `.env` to supply your database name, user, password, port, and session keys:
   ```env
   PORT=5000
   DB_USER=your_postgres_username
   DB_PASSWORD=your_postgres_password
   DB_HOST=localhost
   DB_NAME=factory_pulse
   DB_PORT=5432
   JWT_SECRET=supersecretjwttokenkey
   ```
3. Initialize the database schema and seed basic configuration thresholds:
   ```bash
   node src/utils/reset-db.js
   ```
4. Import the telemetry dataset into your PostgreSQL tables:
   ```bash
   npm run db:import
   ```

---

### 2. 🐍 Run the ETL Analytics Pipeline (Optional / Advanced)
The Python ETL pipeline processes raw machine parameters, calculates reliability statistics, and exports visualizations and reports.

1. Navigate to the **[etl](file:///c:/Users/hp/Desktop/Factory-Pulse/etl)** directory:
   ```bash
   cd etl
   ```
2. Set up a virtual environment and install dependencies:
   ```bash
   python -m venv venv
   .\venv\Scripts\activate
   pip install -r requirements.txt
   pip install reportlab
   ```
3. Execute the full ingestion and statistical analysis run:
   ```bash
   python main.py
   ```
   *Cleaned CSVs, dynamic charts, and executive PDF reports will be compiled under `etl/cleaned/`, `etl/visualizations/`, and `etl/reports/`.*

---

### 3. 🚀 Spin Up the Backend Server
Start the Express API server to serve data to the dashboard.

1. Navigate to the **[backend](file:///c:/Users/hp/Desktop/Factory-Pulse/backend)** directory:
   ```bash
   cd backend
   ```
2. Install npm modules:
   ```bash
   npm install
   ```
3. Launch in development reload mode:
   ```bash
   npm run dev
   ```
   *The server will run on `http://localhost:5000`.*

---

### 4. 💻 Launch the Frontend Dashboard
Start the Vite development server to view the interface.

1. Navigate to the **[frontend](file:///c:/Users/hp/Desktop/Factory-Pulse/frontend)** directory:
   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the dev server:
   ```bash
   npm run dev
   ```
   *Open your browser and navigate to the address shown in the output (typically `http://localhost:5173`).*

---

## 🛡️ Validation & Physical Thresholds
The physical safety ranges tracked by the system include:
- **Temperature**: $50^\circ\text{C}$ to $300^\circ\text{C}$
- **Rotational Speed**: $100\text{ rpm}$ to $1000\text{ rpm}$
- **Pressure**: $30\text{ bar}$ to $250\text{ bar}$
- **Vibration**: $5\text{ mm/s}$ to $120\text{ mm/s}$

Any telemetry signals breaching these safe operating parameters dynamically trigger automated alert logs and negatively impact the machine's overall calculated health index.
