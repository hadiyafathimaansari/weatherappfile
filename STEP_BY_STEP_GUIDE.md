# Step-by-Step Deployment Guide

This guide will walk you through deploying the Weather AI application from start to finish.

## 📋 Prerequisites Checklist

Before starting, ensure you have:
- [ ] Docker installed and running
- [ ] Docker Hub account created
- [ ] Kubernetes cluster access (or local cluster like minikube/kind)
- [ ] kubectl installed and configured
- [ ] GitHub repository set up
- [ ] (Optional) Ansible installed for automation

---

## Step 1: Setup Docker Hub Account

### 1.1 Create Docker Hub Account
1. Go to https://hub.docker.com
2. Sign up for a free account
3. Note your username

### 1.2 Create Access Token
1. Go to Docker Hub → Account Settings → Security
2. Click "New Access Token"
3. Name it (e.g., "github-actions")
4. Copy the token (you'll need it later)
5. **Important**: Save this token - you won't see it again!

---

## Step 2: Setup GitHub Actions

### 2.1 Add GitHub Secrets
1. Go to your GitHub repository
2. Click **Settings** → **Secrets and variables** → **Actions**
3. Click **New repository secret**
4. Add two secrets:

   **Secret 1:**
   - Name: `DOCKER_HUB_USERNAME`
   - Value: Your Docker Hub username

   **Secret 2:**
   - Name: `DOCKER_HUB_TOKEN`
   - Value: The access token you created in Step 1.2

### 2.2 Verify Workflow File
1. Check that `.github/workflows/docker-build-push.yml` exists
2. The workflow will automatically:
   - Build images on push to main/master
   - Push images to Docker Hub
   - Tag images appropriately

### 2.3 Test GitHub Actions
1. Make a small change to your code
2. Commit and push:
   ```bash
   git add .
   git commit -m "Test CI/CD"
   git push origin main
   ```
3. Go to GitHub → **Actions** tab
4. Watch the workflow run
5. Verify images are pushed to Docker Hub

---

## Step 3: Update Configuration Files

### 3.1 Update Docker Hub Username in Kubernetes Files

**File: `k8s/backend-deployment.yaml`**
```yaml
# Find this line (around line 20):
image: YOUR_DOCKERHUB_USERNAME/weather-ai-backend:latest

# Replace with:
image: your-actual-username/weather-ai-backend:latest
```

**File: `k8s/frontend-deployment.yaml`**
```yaml
# Find this line (around line 20):
image: YOUR_DOCKERHUB_USERNAME/weather-ai-frontend:latest

# Replace with:
image: your-actual-username/weather-ai-frontend:latest
```

**File: `.github/workflows/docker-build-push.yml`**
```yaml
# Find this line (around line 7):
DOCKER_HUB_USERNAME: ${{ secrets.DOCKER_HUB_USERNAME }}

# This should already be correct - it uses the secret you set up
```

### 3.2 Update Ansible Variables (if using Ansible)

**File: `ansible/group_vars/all.yml`**
```yaml
# Update these values:
dockerhub_username: "your-actual-username"
dockerhub_token: "your-actual-token"
```

---

## Step 4: Setup Kubernetes Cluster

### 4.1 Verify kubectl Access
```bash
# Test connection
kubectl cluster-info

# Check nodes
kubectl get nodes

# If you see nodes, you're good to go!
```

### 4.2 (If using local cluster) Setup Minikube or Kind

**Option A: Minikube**
```bash
# Install minikube (if not installed)
# macOS: brew install minikube
# Linux: See https://minikube.sigs.k8s.io/docs/start/

# Start minikube
minikube start

# Verify
kubectl get nodes
```

**Option B: Kind (Kubernetes in Docker)**
```bash
# Install kind
# macOS: brew install kind
# Linux: See https://kind.sigs.k8s.io/docs/user/quick-start/

# Create cluster
kind create cluster --name weather-ai

# Verify
kubectl get nodes
```

---

## Step 5: Deploy to Kubernetes (Manual Method)

### 5.1 Create Namespace
```bash
kubectl apply -f k8s/namespace.yaml

# Verify
kubectl get namespace weather-ai
```

### 5.2 Create Docker Hub Secret
```bash
kubectl create secret docker-registry dockerhub-secret \
  --docker-server=https://index.docker.io/v1/ \
  --docker-username=YOUR_DOCKERHUB_USERNAME \
  --docker-password=YOUR_DOCKERHUB_TOKEN \
  --namespace=weather-ai

# Verify
kubectl get secret dockerhub-secret -n weather-ai
```

### 5.3 Create ConfigMap
```bash
kubectl apply -f k8s/configmap.yaml

# Verify
kubectl get configmap -n weather-ai
```

### 5.4 Deploy Backend
```bash
# Apply backend deployment
kubectl apply -f k8s/backend-deployment.yaml

# Apply backend service
kubectl apply -f k8s/backend-service.yaml

# Apply backend HPA
kubectl apply -f k8s/hpa-backend.yaml

# Check status
kubectl get pods -n weather-ai
kubectl get svc -n weather-ai
```

### 5.5 Deploy Frontend
```bash
# Apply frontend deployment
kubectl apply -f k8s/frontend-deployment.yaml

# Apply frontend service
kubectl apply -f k8s/frontend-service.yaml

# Apply frontend HPA
kubectl apply -f k8s/hpa-frontend.yaml

# Check status
kubectl get pods -n weather-ai
```

### 5.6 Verify Deployment
```bash
# Check all resources
kubectl get all -n weather-ai

# Check pod status
kubectl get pods -n weather-ai

# Watch pods (wait until all are "Running")
kubectl get pods -n weather-ai -w

# Check logs
kubectl logs -f deployment/weather-ai-backend -n weather-ai
kubectl logs -f deployment/weather-ai-frontend -n weather-ai
```

### 5.7 Access the Application

**Option A: Port Forward (for testing)**
```bash
# Forward frontend port
kubectl port-forward svc/weather-ai-frontend 8080:80 -n weather-ai

# Open browser: http://localhost:8080
```

**Option B: Get LoadBalancer IP**
```bash
# Get external IP
kubectl get svc weather-ai-frontend -n weather-ai

# Wait for EXTERNAL-IP to be assigned
# Then access: http://EXTERNAL-IP
```

**Option C: Setup Ingress (for production)**
```bash
# Install ingress controller (nginx)
kubectl apply -f https://raw.githubusercontent.com/kubernetes/ingress-nginx/main/deploy/static/provider/cloud/deploy.yaml

# Update k8s/ingress.yaml with your domain
# Then apply:
kubectl apply -f k8s/ingress.yaml
```

---

## Step 6: Deploy with Ansible (Alternative Method)

### 6.1 Install Ansible
```bash
# macOS
brew install ansible

# Ubuntu/Debian
sudo apt-get update
sudo apt-get install ansible

# Verify
ansible --version
```

### 6.2 Install Ansible Collections
```bash
cd ansible
ansible-galaxy collection install -r requirements.yml
```

### 6.3 Configure Inventory
**File: `ansible/inventory.ini`**
```ini
[k8s_cluster]
k8s-master ansible_host=YOUR_MASTER_IP ansible_user=ubuntu
k8s-node1 ansible_host=YOUR_NODE1_IP ansible_user=ubuntu
k8s-node2 ansible_host=YOUR_NODE2_IP ansible_user=ubuntu

# For local deployment:
[k8s_cluster]
localhost ansible_connection=local
```

### 6.4 Configure Variables
**File: `ansible/group_vars/all.yml`**
```yaml
dockerhub_username: "your-actual-username"
dockerhub_token: "your-actual-token"
```

### 6.5 Run Playbook
```bash
# Test connection
ansible all -m ping

# Run playbook
ansible-playbook playbook.yml

# With verbose output
ansible-playbook playbook.yml -v
```

---

## Step 7: Verify Everything Works

### 7.1 Check Pods
```bash
kubectl get pods -n weather-ai

# All pods should be "Running" and "Ready"
# Example output:
# NAME                                  READY   STATUS    RESTARTS   AGE
# weather-ai-backend-xxxxx-xxxxx       1/1     Running   0          2m
# weather-ai-frontend-xxxxx-xxxxx      1/1     Running   0          2m
```

### 7.2 Check Services
```bash
kubectl get svc -n weather-ai

# Should see:
# - weather-ai-backend (ClusterIP)
# - weather-ai-frontend (LoadBalancer or ClusterIP)
```

### 7.3 Check Deployments
```bash
kubectl get deployments -n weather-ai

# Should show:
# - weather-ai-backend (3 replicas)
# - weather-ai-frontend (2 replicas)
```

### 7.4 Test Backend Health
```bash
# Port forward backend
kubectl port-forward svc/weather-ai-backend 3001:80 -n weather-ai

# In another terminal, test:
curl http://localhost:3001/health

# Should return: {"status":"ok","timestamp":"..."}
```

### 7.5 Test Frontend
```bash
# Port forward frontend
kubectl port-forward svc/weather-ai-frontend 8080:80 -n weather-ai

# Open browser: http://localhost:8080
# Should see the Weather AI application
```

---

## Step 8: Monitor and Maintain

### 8.1 View Logs
```bash
# Backend logs
kubectl logs -f deployment/weather-ai-backend -n weather-ai

# Frontend logs
kubectl logs -f deployment/weather-ai-frontend -n weather-ai

# Specific pod logs
kubectl logs <pod-name> -n weather-ai
```

### 8.2 Check HPA Status
```bash
kubectl get hpa -n weather-ai

# Should show current replicas and target metrics
```

### 8.3 Update Deployment
```bash
# Update image
kubectl set image deployment/weather-ai-backend \
  backend=your-username/weather-ai-backend:v2.0 \
  -n weather-ai

# Check rollout status
kubectl rollout status deployment/weather-ai-backend -n weather-ai

# View rollout history
kubectl rollout history deployment/weather-ai-backend -n weather-ai
```

### 8.4 Scale Manually
```bash
# Scale backend
kubectl scale deployment/weather-ai-backend --replicas=5 -n weather-ai

# Scale frontend
kubectl scale deployment/weather-ai-frontend --replicas=3 -n weather-ai
```

---

## Step 9: Troubleshooting Common Issues

### Issue 1: Pods Not Starting
```bash
# Check pod status
kubectl describe pod <pod-name> -n weather-ai

# Common causes:
# - Image pull errors (check Docker Hub secret)
# - Resource limits too low
# - Configuration errors
```

### Issue 2: Images Not Pulling
```bash
# Verify secret exists
kubectl get secret dockerhub-secret -n weather-ai

# Recreate if needed
kubectl delete secret dockerhub-secret -n weather-ai
kubectl create secret docker-registry dockerhub-secret \
  --docker-server=https://index.docker.io/v1/ \
  --docker-username=YOUR_USERNAME \
  --docker-password=YOUR_TOKEN \
  --namespace=weather-ai
```

### Issue 3: Services Not Accessible
```bash
# Check service endpoints
kubectl get endpoints -n weather-ai

# Check service selector matches pod labels
kubectl describe svc weather-ai-backend -n weather-ai
```

### Issue 4: HPA Not Working
```bash
# Check metrics server
kubectl get deployment metrics-server -n kube-system

# Check HPA status
kubectl describe hpa weather-ai-backend-hpa -n weather-ai
```

---

## Step 10: Cleanup (if needed)

### 10.1 Delete Deployment
```bash
# Delete all resources
kubectl delete namespace weather-ai

# Or delete individually
kubectl delete -f k8s/
```

### 10.2 Remove Docker Images (local)
```bash
docker rmi weather-ai-frontend:latest
docker rmi weather-ai-backend:latest
```

---

## ✅ Success Checklist

- [ ] Docker Hub account created
- [ ] GitHub Actions secrets configured
- [ ] Images built and pushed to Docker Hub
- [ ] Kubernetes cluster accessible
- [ ] Namespace created
- [ ] Docker Hub secret created
- [ ] Backend deployed and running
- [ ] Frontend deployed and running
- [ ] Services accessible
- [ ] Application working in browser

---

## 🎉 You're Done!

Your Weather AI application is now deployed! 

**Next Steps:**
- Set up monitoring (Prometheus, Grafana)
- Configure SSL certificates
- Set up CI/CD for automatic deployments
- Add monitoring alerts
- Configure backup strategies

For more details, see:
- `DEPLOYMENT.md` - Full deployment guide
- `k8s/README.md` - Kubernetes specifics
- `ansible/README.md` - Ansible automation

