# Kubernetes Deployment Guide

## Prerequisites

1. Kubernetes cluster (v1.24+)
2. kubectl configured to access your cluster
3. Docker Hub credentials
4. (Optional) Ingress controller (nginx-ingress)
5. (Optional) cert-manager for SSL certificates

## Setup Instructions

### 1. Create Namespace

```bash
kubectl apply -f namespace.yaml
```

### 2. Create Docker Hub Secret

```bash
kubectl create secret docker-registry dockerhub-secret \
  --docker-server=https://index.docker.io/v1/ \
  --docker-username=YOUR_DOCKERHUB_USERNAME \
  --docker-password=YOUR_DOCKERHUB_TOKEN \
  --docker-email=YOUR_EMAIL \
  --namespace=weather-ai
```

### 3. Update Image Names

Edit the following files and replace `YOUR_DOCKERHUB_USERNAME` with your Docker Hub username:
- `backend-deployment.yaml`
- `frontend-deployment.yaml`

### 4. Create ConfigMap

```bash
kubectl apply -f configmap.yaml
```

### 5. Create Secrets (Optional)

Copy `secret.yaml.example` to `secret.yaml` and add your secrets:

```bash
cp secret.yaml.example secret.yaml
# Edit secret.yaml with your values
kubectl apply -f secret.yaml
```

### 6. Deploy Backend

```bash
kubectl apply -f backend-deployment.yaml
kubectl apply -f backend-service.yaml
kubectl apply -f hpa-backend.yaml
```

### 7. Deploy Frontend

```bash
kubectl apply -f frontend-deployment.yaml
kubectl apply -f frontend-service.yaml
kubectl apply -f hpa-frontend.yaml
```

### 8. Deploy Ingress (Optional)

Update `ingress.yaml` with your domain name, then:

```bash
kubectl apply -f ingress.yaml
```

## Verify Deployment

```bash
# Check pods
kubectl get pods -n weather-ai

# Check services
kubectl get svc -n weather-ai

# Check deployments
kubectl get deployments -n weather-ai

# Check HPA
kubectl get hpa -n weather-ai

# View logs
kubectl logs -f deployment/weather-ai-backend -n weather-ai
kubectl logs -f deployment/weather-ai-frontend -n weather-ai
```

## Update Deployment

To update the deployment with new images:

```bash
kubectl set image deployment/weather-ai-backend backend=YOUR_DOCKERHUB_USERNAME/weather-ai-backend:latest -n weather-ai
kubectl set image deployment/weather-ai-frontend frontend=YOUR_DOCKERHUB_USERNAME/weather-ai-frontend:latest -n weather-ai
```

## Rollback

```bash
kubectl rollout undo deployment/weather-ai-backend -n weather-ai
kubectl rollout undo deployment/weather-ai-frontend -n weather-ai
```

## Cleanup

```bash
kubectl delete namespace weather-ai
```

