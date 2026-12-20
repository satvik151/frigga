# MongoDB Atlas Free-Tier Setup Guide

Follow these steps to connect SpendWise to a real, persistent **MongoDB Atlas (M0 Free Tier)** database.

## 1. Create an Atlas Cluster
1. Sign up or log in at https://www.mongodb.com/cloud/atlas.
2. Create a new Project (e.g. `SpendWise`).
3. Click **Build a Database** -> select **M0 (Free)** -> choose a cloud provider/region close to you -> click **Create Deployment**.

## 2. Create a Database User
1. In the **Database Access** tab (or Quickstart), create a user with **Password** authentication (e.g., username `spendwise_app` and a strong generated password).
2. Grant the **Read and write to any database** built-in role.

## 3. Configure Network Access
1. Go to **Network Access** -> **Add IP Address**.
2. Click **Add Current IP Address** (or `0.0.0.0/0` temporarily for testing from dynamic IPs).

## 4. Get Your Connection String
1. Go to **Database** -> click **Connect** on your M0 cluster -> **Drivers** (Node.js).
2. Copy the SRV connection string:
   ```text
   mongodb+srv://<username>:<password>@<cluster-host>/?retryWrites=true&w=majority&appName=SpendWise
   ```
3. Insert the database name `spendwise` before the `?`:
   ```text
   mongodb+srv://<username>:<password>@<cluster-host>/spendwise?retryWrites=true&w=majority&appName=SpendWise
   ```

## 5. Update `server/.env`
Copy `server/.env.example` to `server/.env` and update these exact values:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster-host>/spendwise?retryWrites=true&w=majority&appName=SpendWise
JWT_SECRET=<replace-with-a-32+-char-random-secret>
JWT_EXPIRES_IN=7d
CORS_ORIGIN=http://localhost:5173
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX=20
```

> **Tip**: Generate a strong `JWT_SECRET` with:
> `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`

## 6. Seed and Verify
```bash
cd server
npm run seed
npm run dev
```
Then in a second terminal:
```bash
cd client
npm run dev
```
And run the verification script (`bash scripts/verify.sh` or `.\scripts\verify.ps1`).
After confirming everything works on Atlas, update the `Local MongoDB service` bullet in `README.md` under **Known Limitations**.
