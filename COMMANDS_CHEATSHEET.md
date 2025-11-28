# Quick Commands Cheat Sheet

## 🚀 Quick Start Commands

### 1. GitHub Actions Setup
```bash
# No commands needed - just add secrets in GitHub UI
# Settings → Secrets → Actions → New repository secret
```

### 2. Build Docker Images Locally
```bash
# Build frontend
docker build -f Dockerfile.frontend -t weather-ai-frontend:latest .

# Build backend
docker build -f Dockerfile.backend -t weather-ai-backend:latest .

# Test locally
docker run -p 3001:3001 weather-ai-backend:latest
docker run -p 80:80 weather-ai-frontend:latest
```

### 3. Push to Docker Hub
```bash
# Login
docker login

# Tag
docker tag weather-ai-frontend:latest YOUR_USERNAME/weather-ai-frontend:latest
docker tag weather-ai-backend:latest YOUR_USERNAME/weather-ai-backend:latest

# Push
docker push YOUR_USERNAME/weather-ai-frontend:latest
docker push YOUR_USERNAME/weather-ai-backend:latest
```

### 4. Kubernetes Deployment (One Command)
```bash
# Deploy everything at once
kubectl apply -f k8s/
```

### 5. Kubernetes Step-by-Step
```bash
# 1. Create namespace
kubectl apply -f k8s/namespace.yaml

# 2. Create Docker Hub secret
kubectl create secret docker-registry dockerhub-secret \
  --docker-server=https://index.docker.io/v1/ \
  --docker-username=YOUR_USERNAME \
  --docker-password=YOUR_TOKEN \
  --namespace=weather-ai

# 3. Create config
kubectl apply -f k8s/configmap.yaml

# 4. Deploy backend
kubectl apply -f k8s/backend-deployment.yaml
kubectl apply -f k8s/backend-service.yaml
kubectl apply -f k8s/hpa-backend.yaml

# 5. Deploy frontend
kubectl apply -f k8s/frontend-deployment.yaml
kubectl apply -f k8s/frontend-service.yaml
kubectl apply -f k8s/hpa-frontend.yaml
```

---

## 📊 Monitoring Commands

### Check Status
```bash
# All resources
kubectl get all -n weather-ai

# Pods
kubectl get pods -n weather-ai

# Services
kubectl get svc -n weather-ai

# Deployments
kubectl get deployments -n weather-ai

# HPA
kubectl get hpa -n weather-ai
```

### View Logs
```bash
# Backend logs
kubectl logs -f deployment/weather-ai-backend -n weather-ai

# Frontend logs
kubectl logs -f deployment/weather-ai-frontend -n weather-ai

# Specific pod
kubectl logs <pod-name> -n weather-ai

# All pods
kubectl logs -f -l app=weather-ai-backend -n weather-ai
```

### Describe Resources
```bash
# Pod details
kubectl describe pod <pod-name> -n weather-ai

# Service details
kubectl describe svc weather-ai-backend -n weather-ai

# Deployment details
kubectl describe deployment weather-ai-backend -n weather-ai
```

---

## 🔧 Management Commands

### Update Deployment
```bash
# Update image
kubectl set image deployment/weather-ai-backend \
  backend=YOUR_USERNAME/weather-ai-backend:v2.0 \
  -n weather-ai

# Check rollout
kubectl rollout status deployment/weather-ai-backend -n weather-ai

# Rollback
kubectl rollout undo deployment/weather-ai-backend -n weather-ai

# History
kubectl rollout history deployment/weather-ai-backend -n weather-ai
```

### Scale
```bash
# Manual scale
kubectl scale deployment/weather-ai-backend --replicas=5 -n weather-ai

# HPA will auto-scale based on metrics
```

### Restart
```bash
# Restart deployment
kubectl rollout restart deployment/weather-ai-backend -n weather-ai
kubectl rollout restart deployment/weather-ai-frontend -n weather-ai
```

---

## 🌐 Access Commands

### Port Forward
```bash
# Frontend
kubectl port-forward svc/weather-ai-frontend 8080:80 -n weather-ai
# Access: http://localhost:8080

# Backend
kubectl port-forward svc/weather-ai-backend 3001:80 -n weather-ai
# Access: http://localhost:3001
```

### Get External IP
```bash
# For LoadBalancer service
kubectl get svc weather-ai-frontend -n weather-ai

# Watch until EXTERNAL-IP is assigned
watch kubectl get svc weather-ai-frontend -n weather-ai
```

### Exec into Pod
```bash
# Get shell access
kubectl exec -it <pod-name> -n weather-ai -- /bin/sh

# Run command
kubectl exec <pod-name> -n weather-ai -- env
```

---

## 🧹 Cleanup Commands

### Delete Resources
```bash
# Delete everything in namespace
kubectl delete namespace weather-ai

# Delete specific resources
kubectl delete -f k8s/backend-deployment.yaml
kubectl delete -f k8s/frontend-deployment.yaml

# Delete all in directory
kubectl delete -f k8s/
```

### Clean Docker (local)
```bash
# Remove images
docker rmi weather-ai-frontend:latest
docker rmi weather-ai-backend:latest

# Prune system
docker system prune -a
```

---

## 🔍 Troubleshooting Commands

### Debug Pod Issues
```bash
# Check pod events
kubectl describe pod <pod-name> -n weather-ai

# Check pod logs
kubectl logs <pod-name> -n weather-ai

# Check previous container logs (if crashed)
kubectl logs <pod-name> -n weather-ai --previous
```

### Debug Service Issues
```bash
# Check endpoints
kubectl get endpoints -n weather-ai

# Check service details
kubectl describe svc weather-ai-backend -n weather-ai

# Test service from pod
kubectl run -it --rm debug --image=busybox --restart=Never -n weather-ai -- wget -O- http://weather-ai-backend:80/health
```

### Debug Network Issues
```bash
# Check network policies
kubectl get networkpolicies -n weather-ai

# Test connectivity
kubectl run -it --rm debug --image=busybox --restart=Never -n weather-ai -- ping weather-ai-backend
```

---

## 📦 Ansible Commands

### Setup
```bash
# Install collections
cd ansible
ansible-galaxy collection install -r requirements.yml
```

### Run Playbook
```bash
# Test connection
ansible all -m ping

# Run playbook
ansible-playbook playbook.yml

# Verbose
ansible-playbook playbook.yml -v

# Check mode (dry-run)
ansible-playbook playbook.yml --check
```

---

## 🎯 Quick Reference

### Most Common Commands
```bash
# Deploy everything
kubectl apply -f k8s/

# Check status
kubectl get all -n weather-ai

# View logs
kubectl logs -f deployment/weather-ai-backend -n weather-ai

# Port forward
kubectl port-forward svc/weather-ai-frontend 8080:80 -n weather-ai

# Update image
kubectl set image deployment/weather-ai-backend backend=IMAGE:TAG -n weather-ai

# Delete everything
kubectl delete namespace weather-ai
```

### Environment Variables
```bash
# Set namespace for all commands
export NAMESPACE=weather-ai

# Then use:
kubectl get pods -n $NAMESPACE
```

### Aliases (add to ~/.bashrc or ~/.zshrc)
```bash
alias kgp='kubectl get pods'
alias kgs='kubectl get svc'
alias kgd='kubectl get deployments'
alias kga='kubectl get all'
alias kwn='kubectl -n weather-ai'
alias klogb='kubectl logs -f deployment/weather-ai-backend -n weather-ai'
alias klogf='kubectl logs -f deployment/weather-ai-frontend -n weather-ai'
```

---

## 📝 Notes

- Replace `YOUR_USERNAME` with your actual Docker Hub username
- Replace `YOUR_TOKEN` with your Docker Hub access token
- All commands assume namespace `weather-ai`
- For production, always use specific image tags instead of `latest`

