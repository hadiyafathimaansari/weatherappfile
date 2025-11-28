# Deployment Guide

This guide covers the complete deployment process for the Weather AI application using Docker, Kubernetes, GitHub Actions, and Ansible.

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Docker Setup](#docker-setup)
3. [GitHub Actions CI/CD](#github-actions-cicd)
4. [Kubernetes Deployment](#kubernetes-deployment)
5. [Ansible Automation](#ansible-automation)
6. [Troubleshooting](#troubleshooting)

## Prerequisites

- Docker installed and running
- Docker Hub account
- Kubernetes cluster (v1.24+)
- kubectl configured
- GitHub repository
- Ansible 2.9+ (for automation)

## Docker Setup

### Build Images Locally

```bash
# Build frontend image
docker build -f Dockerfile.frontend -t weather-ai-frontend:latest .

# Build backend image
docker build -f Dockerfile.backend -t weather-ai-backend:latest .
```

### Test Images Locally

```bash
# Run backend
docker run -p 3001:3001 weather-ai-backend:latest

# Run frontend
docker run -p 80:80 weather-ai-frontend:latest
```

### Push to Docker Hub

```bash
# Login to Docker Hub
docker login

# Tag images
docker tag weather-ai-frontend:latest YOUR_USERNAME/weather-ai-frontend:latest
docker tag weather-ai-backend:latest YOUR_USERNAME/weather-ai-backend:latest

# Push images
docker push YOUR_USERNAME/weather-ai-frontend:latest
docker push YOUR_USERNAME/weather-ai-backend:latest
```

## GitHub Actions CI/CD

### Setup Secrets

In your GitHub repository, go to Settings > Secrets and variables > Actions, and add:

- `DOCKER_HUB_USERNAME`: Your Docker Hub username
- `DOCKER_HUB_TOKEN`: Your Docker Hub access token (create at https://hub.docker.com/settings/security)

### Workflow Features

The GitHub Actions workflow (`.github/workflows/docker-build-push.yml`) will:

- Build both frontend and backend Docker images
- Push images to Docker Hub on push to main/master
- Tag images with branch name, SHA, and version tags
- Use Docker layer caching for faster builds

### Manual Trigger

The workflow runs automatically on:
- Push to main/master branch
- Pull requests to main/master
- Tag pushes (v*)

## Kubernetes Deployment

### Quick Start

1. **Update image names** in Kubernetes manifests:
   ```bash
   # Replace YOUR_DOCKERHUB_USERNAME in:
   # - k8s/backend-deployment.yaml
   # - k8s/frontend-deployment.yaml
   ```

2. **Create namespace and secrets**:
   ```bash
   kubectl apply -f k8s/namespace.yaml
   kubectl create secret docker-registry dockerhub-secret \
     --docker-server=https://index.docker.io/v1/ \
     --docker-username=YOUR_USERNAME \
     --docker-password=YOUR_TOKEN \
     --namespace=weather-ai
   ```

3. **Deploy application**:
   ```bash
   kubectl apply -f k8s/configmap.yaml
   kubectl apply -f k8s/backend-deployment.yaml
   kubectl apply -f k8s/backend-service.yaml
   kubectl apply -f k8s/frontend-deployment.yaml
   kubectl apply -f k8s/frontend-service.yaml
   kubectl apply -f k8s/hpa-backend.yaml
   kubectl apply -f k8s/hpa-frontend.yaml
   ```

4. **Verify deployment**:
   ```bash
   kubectl get pods -n weather-ai
   kubectl get svc -n weather-ai
   ```

See `k8s/README.md` for detailed instructions.

## Ansible Automation

### Setup

1. **Install Ansible collections**:
   ```bash
   cd ansible
   ansible-galaxy collection install -r requirements.yml
   ```

2. **Configure inventory** (`ansible/inventory.ini`):
   ```ini
   [k8s_cluster]
   k8s-master ansible_host=YOUR_MASTER_IP ansible_user=ubuntu
   ```

3. **Configure variables** (`ansible/group_vars/all.yml`):
   ```yaml
   dockerhub_username: "your-username"
   dockerhub_token: "your-token"
   ```

### Deploy with Ansible

```bash
cd ansible
ansible-playbook playbook.yml
```

See `ansible/README.md` for detailed instructions.

## Complete Deployment Workflow

### Option 1: Automated (Recommended)

1. **Push code to GitHub**:
   ```bash
   git add .
   git commit -m "Deploy application"
   git push origin main
   ```

2. **GitHub Actions builds and pushes images** automatically

3. **Deploy to Kubernetes**:
   ```bash
   # Using kubectl
   kubectl apply -f k8s/
   
   # Or using Ansible
   cd ansible
   ansible-playbook playbook.yml
   ```

### Option 2: Manual

1. **Build and push images manually** (see Docker Setup)

2. **Deploy to Kubernetes** (see Kubernetes Deployment)

## Monitoring and Maintenance

### Check Application Status

```bash
# Pods
kubectl get pods -n weather-ai

# Services
kubectl get svc -n weather-ai

# Deployments
kubectl get deployments -n weather-ai

# HPA
kubectl get hpa -n weather-ai

# Logs
kubectl logs -f deployment/weather-ai-backend -n weather-ai
kubectl logs -f deployment/weather-ai-frontend -n weather-ai
```

### Update Deployment

```bash
# Update image
kubectl set image deployment/weather-ai-backend \
  backend=YOUR_USERNAME/weather-ai-backend:v2.0 \
  -n weather-ai

# Rollout status
kubectl rollout status deployment/weather-ai-backend -n weather-ai
```

### Scale Deployment

```bash
# Manual scaling
kubectl scale deployment/weather-ai-backend --replicas=5 -n weather-ai

# HPA will auto-scale based on metrics
```

## Troubleshooting

### Images Not Pulling

- Check Docker Hub secret is created correctly
- Verify image names match in deployment files
- Check image exists in Docker Hub

### Pods Not Starting

```bash
# Check pod events
kubectl describe pod <pod-name> -n weather-ai

# Check logs
kubectl logs <pod-name> -n weather-ai
```

### Services Not Accessible

- Verify service selectors match pod labels
- Check service type (ClusterIP vs LoadBalancer)
- Verify ingress is configured correctly

### HPA Not Working

- Ensure metrics-server is installed
- Check resource requests/limits are set
- Verify HPA metrics configuration

## Security Best Practices

1. **Use secrets for sensitive data**:
   ```bash
   kubectl create secret generic app-secrets \
     --from-literal=api-key=value \
     -n weather-ai
   ```

2. **Use image pull secrets** for private registries

3. **Enable RBAC** for service accounts

4. **Use network policies** to restrict traffic

5. **Scan images** for vulnerabilities

## Additional Resources

- [Kubernetes Documentation](https://kubernetes.io/docs/)
- [Docker Documentation](https://docs.docker.com/)
- [Ansible Documentation](https://docs.ansible.com/)
- [GitHub Actions Documentation](https://docs.github.com/en/actions)

