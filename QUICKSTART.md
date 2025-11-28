# Quick Start Guide

## 🚀 Complete Deployment Setup

This project includes everything you need for a full-stack deployment:

### 📦 What's Included

1. **Backend API Server** (`backend/`)
   - Express.js server
   - Weather API endpoints
   - Health check endpoints

2. **Docker Configuration**
   - `Dockerfile.frontend` - Frontend container
   - `Dockerfile.backend` - Backend container
   - `nginx.conf` - Nginx configuration

3. **GitHub Actions CI/CD** (`.github/workflows/`)
   - Automatic Docker image builds
   - Push to Docker Hub on commits

4. **Kubernetes Manifests** (`k8s/`)
   - Deployments, Services, Ingress
   - Horizontal Pod Autoscalers (HPA)
   - ConfigMaps and Secrets

5. **Ansible Automation** (`ansible/`)
   - Automated deployment playbooks
   - Infrastructure as Code

## ⚡ Quick Start (5 minutes)

### 1. Setup GitHub Actions

1. Go to your GitHub repo → Settings → Secrets
2. Add secrets:
   - `DOCKER_HUB_USERNAME`: Your Docker Hub username
   - `DOCKER_HUB_TOKEN`: Your Docker Hub access token

3. Push to main branch - images will build automatically!

### 2. Deploy to Kubernetes

```bash
# Update image names in k8s/*.yaml files
# Replace YOUR_DOCKERHUB_USERNAME with your Docker Hub username

# Create namespace and secrets
kubectl apply -f k8s/namespace.yaml
kubectl create secret docker-registry dockerhub-secret \
  --docker-server=https://index.docker.io/v1/ \
  --docker-username=YOUR_USERNAME \
  --docker-password=YOUR_TOKEN \
  --namespace=weather-ai

# Deploy everything
kubectl apply -f k8s/
```

### 3. Or Use Ansible

```bash
cd ansible

# Edit group_vars/all.yml with your Docker Hub credentials
# Edit inventory.ini with your cluster IPs

# Install collections
ansible-galaxy collection install -r requirements.yml

# Deploy
ansible-playbook playbook.yml
```

## 📋 File Structure

```
project/
├── backend/                 # Backend API server
│   ├── server.js
│   └── package.json
├── k8s/                    # Kubernetes manifests
│   ├── namespace.yaml
│   ├── backend-*.yaml
│   ├── frontend-*.yaml
│   └── README.md
├── ansible/                # Ansible automation
│   ├── playbook.yml
│   ├── inventory.ini
│   └── roles/
├── .github/workflows/      # CI/CD
│   └── docker-build-push.yml
├── Dockerfile.frontend
├── Dockerfile.backend
└── DEPLOYMENT.md          # Full deployment guide
```

## 🔧 Configuration

### Docker Hub
- Update `YOUR_DOCKERHUB_USERNAME` in:
  - `k8s/backend-deployment.yaml`
  - `k8s/frontend-deployment.yaml`
  - `.github/workflows/docker-build-push.yml`

### Kubernetes
- Update domain in `k8s/ingress.yaml` (if using ingress)
- Adjust replica counts in deployment files
- Modify resource limits as needed

### Ansible
- Edit `ansible/group_vars/all.yml` for variables
- Edit `ansible/inventory.ini` for cluster nodes

## ✅ Verify Deployment

```bash
# Check pods
kubectl get pods -n weather-ai

# Check services
kubectl get svc -n weather-ai

# Check logs
kubectl logs -f deployment/weather-ai-backend -n weather-ai
```

## 📚 Documentation

- **Full Deployment Guide**: See `DEPLOYMENT.md`
- **Kubernetes Setup**: See `k8s/README.md`
- **Ansible Setup**: See `ansible/README.md`

## 🆘 Need Help?

1. Check the troubleshooting section in `DEPLOYMENT.md`
2. Verify all prerequisites are installed
3. Check logs: `kubectl logs -n weather-ai`
4. Verify secrets are created correctly

## 🎯 Next Steps

1. ✅ Set up GitHub Actions secrets
2. ✅ Update Docker Hub username in manifests
3. ✅ Deploy to Kubernetes
4. ✅ Configure domain and SSL (optional)
5. ✅ Set up monitoring and alerts

Happy deploying! 🚀

