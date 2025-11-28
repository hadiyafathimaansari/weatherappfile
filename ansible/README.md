# Ansible Playbook for Weather AI Deployment

This Ansible playbook automates the deployment of the Weather AI application to a Kubernetes cluster.

## Prerequisites

1. Ansible 2.9+ installed
2. Python 3.6+ on control machine
3. kubectl installed and configured
4. Access to Kubernetes cluster
5. Docker Hub credentials

## Installation

### 1. Install Ansible (if not already installed)

```bash
# On macOS
brew install ansible

# On Ubuntu/Debian
sudo apt-get update
sudo apt-get install ansible

# On CentOS/RHEL
sudo yum install ansible
```

### 2. Install Required Ansible Collections

```bash
ansible-galaxy collection install -r requirements.yml
```

### 3. Configure Inventory

Edit `inventory.ini` and update with your Kubernetes cluster node IPs:

```ini
[k8s_cluster]
k8s-master ansible_host=192.168.1.10 ansible_user=ubuntu
k8s-node1 ansible_host=192.168.1.11 ansible_user=ubuntu
k8s-node2 ansible_host=192.168.1.12 ansible_user=ubuntu
```

### 4. Configure Variables

Edit `group_vars/all.yml` and update:
- `dockerhub_username`: Your Docker Hub username
- `dockerhub_token`: Your Docker Hub access token
- Other configuration as needed

## Usage

### Deploy Application

```bash
# Run the playbook
ansible-playbook playbook.yml

# Run with specific variables
ansible-playbook playbook.yml -e "dockerhub_username=myuser dockerhub_token=mytoken"

# Run with verbose output
ansible-playbook playbook.yml -v

# Run with check mode (dry-run)
ansible-playbook playbook.yml --check
```

### Update Deployment

To update the deployment with new images:

```bash
ansible-playbook playbook.yml -e "backend_image=myuser/weather-ai-backend:v2.0"
```

### Rollback Deployment

```bash
# Rollback to previous version
kubectl rollout undo deployment/weather-ai-backend -n weather-ai
kubectl rollout undo deployment/weather-ai-frontend -n weather-ai
```

## Playbook Structure

```
ansible/
├── playbook.yml              # Main playbook
├── inventory.ini             # Inventory file
├── group_vars/
│   └── all.yml              # Global variables
├── roles/
│   ├── k8s_deployment/      # Kubernetes setup role
│   │   └── tasks/
│   │       └── main.yml
│   └── app_deployment/      # Application deployment role
│       └── tasks/
│           └── main.yml
├── requirements.yml          # Ansible collection requirements
├── ansible.cfg              # Ansible configuration
└── README.md                # This file
```

## Variables

Key variables that can be customized:

- `dockerhub_username`: Docker Hub username
- `dockerhub_token`: Docker Hub access token
- `k8s_namespace`: Kubernetes namespace (default: weather-ai)
- `frontend_replicas`: Number of frontend replicas (default: 2)
- `backend_replicas`: Number of backend replicas (default: 3)
- `frontend_image`: Frontend Docker image
- `backend_image`: Backend Docker image

## Troubleshooting

### Check Ansible Connection

```bash
ansible all -m ping
```

### Check Kubernetes Access

```bash
kubectl get nodes
kubectl get namespaces
```

### View Deployment Logs

```bash
kubectl logs -f deployment/weather-ai-backend -n weather-ai
kubectl logs -f deployment/weather-ai-frontend -n weather-ai
```

### Check Pod Status

```bash
kubectl get pods -n weather-ai
kubectl describe pod <pod-name> -n weather-ai
```

## Security Notes

- Never commit sensitive information (tokens, passwords) to version control
- Use Ansible Vault for encrypting sensitive variables:
  ```bash
  ansible-vault encrypt group_vars/all.yml
  ansible-playbook playbook.yml --ask-vault-pass
  ```
- Use SSH keys for authentication instead of passwords
- Restrict access to the inventory file

