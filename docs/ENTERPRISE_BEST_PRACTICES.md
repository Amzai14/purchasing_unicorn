# Bonnes Pratiques Enterprise - AchatNews

## Architecture et Sécurité

### 1. Multi-Tenancy

#### Isolation des Données
```javascript
// Middleware pour injecter automatiquement l'enterprise
const enterpriseMiddleware = async (req, res, next) => {
  const enterpriseId = req.headers['x-enterprise-id'] || req.user?.enterprise;
  if (!enterpriseId) {
    return res.status(403).json({ error: 'Enterprise ID required' });
  }
  req.enterpriseId = enterpriseId;
  next();
};

// Utilisation dans les modèles
const getEnterpriseFilter = (enterpriseId) => ({
  $or: [
    { enterprise: enterpriseId },
    { 'team.enterprise': enterpriseId },
    { 'user.enterprise': enterpriseId }
  ]
});
```

#### Quotas et Limitations
```javascript
// Service de vérification des quotas
class QuotaService {
  static async checkQuotas(enterpriseId, action) {
    const enterprise = await Enterprise.findById(enterpriseId);
    const usage = await this.getCurrentUsage(enterpriseId);
    
    const limits = {
      articles: enterprise.quotas.maxArticles,
      users: enterprise.quotas.maxUsers,
      storage: enterprise.quotas.storageGB,
      apiCalls: enterprise.quotas.apiCallsPerDay
    };
    
    return this.validateQuotas(usage, limits, action);
  }
}
```

### 2. Sécurité Avancée

#### Authentification et Autorisation
```javascript
// JWT avec rotation automatique
const jwtConfig = {
  secret: process.env.JWT_SECRET,
  expiresIn: '24h',
  refreshExpiresIn: '7d',
  algorithm: 'HS512',
  issuer: 'achatnews-enterprise',
  audience: 'achatnews-users'
};

// Middleware de vérification des permissions
const checkPermission = (requiredPermission) => {
  return async (req, res, next) => {
    const user = req.user;
    const resource = req.params.id;
    
    const hasPermission = await PermissionService.check(
      user.id, 
      requiredPermission, 
      resource,
      req.enterpriseId
    );
    
    if (!hasPermission) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }
    next();
  };
};
```

#### Audit et Conformité
```javascript
// Service d'audit automatique
class AuditService {
  static async log(action, actor, resource, details = {}) {
    const auditLog = new AuditLog({
      action,
      actor: actor.id,
      resource: {
        type: resource.type,
        id: resource.id,
        name: resource.name
      },
      team: actor.activeTeam,
      details,
      security: {
        ipAddress: req.ip,
        userAgent: req.headers['user-agent'],
        sessionId: req.session?.id
      },
      riskLevel: this.calculateRiskLevel(action, details),
      timestamp: new Date()
    });
    
    await auditLog.save();
  }
}
```

### 3. Performance et Monitoring

#### Métriques en Temps Réel
```javascript
// Service de métriques
class MetricsService {
  static async recordMetric(type, category, value, metadata = {}) {
    const metric = new Metrics({
      type,
      category,
      name: `${type}_${category}`,
      value: {
        current: value,
        timestamp: new Date()
      },
      metadata,
      enterprise: metadata.enterpriseId,
      team: metadata.teamId,
      user: metadata.userId
    });
    
    await metric.save();
    
    // Vérifier les seuils et déclencher des alertes
    await this.checkThresholds(metric);
  }
  
  static async checkThresholds(metric) {
    if (metric.thresholds?.warning && metric.value.current >= metric.thresholds.warning) {
      await NotificationService.createAlert('warning', metric);
    }
  }
}
```

#### Cache et Optimisation
```javascript
// Configuration Redis pour le cache
const redisConfig = {
  host: process.env.REDIS_HOST,
  port: process.env.REDIS_PORT,
  password: process.env.REDIS_PASSWORD,
  db: 0,
  keyPrefix: 'achatnews:',
  retryDelayOnFailover: 100,
  maxRetriesPerRequest: 3
};

// Service de cache
class CacheService {
  static async get(key, enterpriseId) {
    const fullKey = `${enterpriseId}:${key}`;
    return await redis.get(fullKey);
  }
  
  static async set(key, value, ttl = 3600, enterpriseId) {
    const fullKey = `${enterpriseId}:${key}`;
    return await redis.setex(fullKey, ttl, JSON.stringify(value));
  }
}
```

## Conformité RGPD/SOC2

### 1. Gestion des Consentements
```javascript
// Service de gestion RGPD
class GDPRService {
  static async recordConsent(userId, enterpriseId, purposes, version) {
    const compliance = new Compliance({
      enterprise: enterpriseId,
      user: userId,
      type: 'gdpr',
      dataCategory: 'personal',
      consent: {
        given: true,
        givenAt: new Date(),
        purposes,
        version,
        legalBasis: 'consent',
        granular: true
      }
    });
    
    await compliance.save();
    await AuditService.log('consent_recorded', userId, { type: 'user', id: userId });
  }
  
  static async processErasureRequest(userId, enterpriseId, reason) {
    const compliance = await Compliance.findOne({
      enterprise: enterpriseId,
      user: userId,
      type: 'gdpr'
    });
    
    compliance.rightToErasure.requested = true;
    compliance.rightToErasure.requestedAt = new Date();
    compliance.rightToErasure.reason = reason;
    
    await compliance.save();
    
    // Programmer la suppression des données
    await this.scheduleDataErasure(userId, enterpriseId);
  }
}
```

### 2. Rétention des Données
```javascript
// Service de rétention automatique
class RetentionService {
  static async cleanupExpiredData() {
    const retentionPolicies = {
      '30_days': 30 * 24 * 60 * 60 * 1000,
      '90_days': 90 * 24 * 60 * 60 * 1000,
      '1_year': 365 * 24 * 60 * 60 * 1000,
      '7_years': 7 * 365 * 24 * 60 * 60 * 1000
    };
    
    for (const [policy, period] of Object.entries(retentionPolicies)) {
      const cutoffDate = new Date(Date.now() - period);
      
      // Supprimer les données expirées
      await Article.deleteMany({
        'security.dataRetention': policy,
        createdAt: { $lt: cutoffDate },
        'security.legalHold': { $ne: true }
      });
      
      await AuditLog.deleteMany({
        'compliance.retention': policy,
        timestamp: { $lt: cutoffDate }
      });
    }
  }
}
```

## Intégrations Enterprise

### 1. SSO/SAML
```javascript
// Configuration SAML
const samlConfig = {
  entryPoint: process.env.SAML_ENTRY_POINT,
  issuer: process.env.SAML_ISSUER,
  cert: process.env.SAML_CERT,
  privateKey: process.env.SAML_PRIVATE_KEY,
  callbackUrl: `${process.env.BASE_URL}/auth/saml/callback`,
  validateInResponseTo: false,
  requestIdExpirationPeriodMs: 28800000, // 8 hours
  acceptedClockSkewMs: -1
};

// Service SSO
class SSOService {
  static async authenticateUser(samlResponse, enterpriseId) {
    const profile = await this.parseSAMLResponse(samlResponse);
    
    // Vérifier si l'utilisateur existe
    let user = await User.findOne({
      email: profile.email,
      'teamRoles.team': { $in: await this.getEnterpriseTeams(enterpriseId) }
    });
    
    if (!user) {
      // Auto-provisioning si activé
      if (await this.isAutoProvisioningEnabled(enterpriseId)) {
        user = await this.createUserFromSAML(profile, enterpriseId);
      } else {
        throw new Error('User not found and auto-provisioning disabled');
      }
    }
    
    return user;
  }
}
```

### 2. API Enterprise
```javascript
// Middleware de rate limiting par enterprise
const enterpriseRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: async (req) => {
    const enterprise = await Enterprise.findById(req.enterpriseId);
    return enterprise.quotas.apiCallsPerDay / 96; // Répartir sur 96 périodes de 15min
  },
  keyGenerator: (req) => `${req.enterpriseId}:${req.ip}`,
  handler: (req, res) => {
    res.status(429).json({
      error: 'Rate limit exceeded',
      retryAfter: Math.ceil(15 * 60 / 1000)
    });
  }
});

// API Routes avec authentification enterprise
app.use('/api/v1/enterprise', 
  authenticateToken,
  enterpriseMiddleware,
  enterpriseRateLimit,
  enterpriseRoutes
);
```

## Monitoring et Alertes

### 1. Métriques Business
```javascript
// Service de métriques business
class BusinessMetricsService {
  static async trackUserEngagement(enterpriseId) {
    const metrics = await User.aggregate([
      { $match: { 'teamRoles.team': { $in: await this.getEnterpriseTeams(enterpriseId) } } },
      {
        $lookup: {
          from: 'sessions',
          localField: '_id',
          foreignField: 'user',
          as: 'sessions'
        }
      },
      {
        $group: {
          _id: null,
          totalUsers: { $sum: 1 },
          activeUsers: {
            $sum: {
              $cond: [
                { $gt: [{ $size: '$sessions' }, 0] },
                1,
                0
              ]
            }
          },
          averageSessionDuration: { $avg: '$sessions.duration' }
        }
      }
    ]);
    
    await MetricsService.recordMetric(
      'business',
      'user_engagement',
      metrics[0],
      { enterpriseId }
    );
  }
}
```

### 2. Alertes de Sécurité
```javascript
// Service d'alertes de sécurité
class SecurityAlertService {
  static async detectAnomalies(enterpriseId) {
    const recentActivity = await AuditLog.find({
      team: { $in: await this.getEnterpriseTeams(enterpriseId) },
      timestamp: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) }
    });
    
    const anomalies = this.analyzeActivity(recentActivity);
    
    for (const anomaly of anomalies) {
      await Security.create({
        enterprise: enterpriseId,
        type: 'anomaly_detection',
        severity: anomaly.severity,
        details: {
          title: 'Anomalous Activity Detected',
          description: anomaly.description,
          indicators: anomaly.indicators
        }
      });
      
      await NotificationService.createSecurityAlert(anomaly);
    }
  }
}
```

## Tests et Qualité

### 1. Tests d'Intégration
```javascript
// Tests pour le multi-tenancy
describe('Enterprise Isolation', () => {
  it('should isolate data between enterprises', async () => {
    const enterprise1 = await createTestEnterprise();
    const enterprise2 = await createTestEnterprise();
    
    const user1 = await createTestUser(enterprise1.id);
    const user2 = await createTestUser(enterprise2.id);
    
    const collection1 = await createTestCollection(user1.id, enterprise1.id);
    const collection2 = await createTestCollection(user2.id, enterprise2.id);
    
    // Vérifier l'isolation
    const collectionsForEnterprise1 = await Collection.find({
      enterprise: enterprise1.id
    });
    
    expect(collectionsForEnterprise1).toHaveLength(1);
    expect(collectionsForEnterprise1[0]._id.toString()).toBe(collection1._id.toString());
  });
});
```

### 2. Tests de Performance
```javascript
// Tests de charge
describe('Performance Tests', () => {
  it('should handle concurrent users', async () => {
    const enterprise = await createTestEnterprise();
    const users = await createTestUsers(enterprise.id, 100);
    
    const startTime = Date.now();
    
    await Promise.all(users.map(user => 
      simulateUserActivity(user.id, enterprise.id)
    ));
    
    const endTime = Date.now();
    const duration = endTime - startTime;
    
    expect(duration).toBeLessThan(5000); // 5 secondes max
  });
});
```

## Déploiement et DevOps

### 1. Configuration Docker
```dockerfile
# Dockerfile pour l'application enterprise
FROM node:18-alpine

WORKDIR /app

# Installation des dépendances
COPY package*.json ./
RUN npm ci --only=production

# Copie du code
COPY . .

# Variables d'environnement enterprise
ENV NODE_ENV=production
ENV MONGODB_URI=mongodb://mongo:27017/achatnews_enterprise
ENV REDIS_URL=redis://redis:6379
ENV JWT_SECRET=${JWT_SECRET}
ENV ENCRYPTION_KEY=${ENCRYPTION_KEY}

# Exposition du port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD curl -f http://localhost:3000/health || exit 1

CMD ["npm", "start"]
```

### 2. Configuration Kubernetes
```yaml
# k8s-deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: achatnews-enterprise
spec:
  replicas: 3
  selector:
    matchLabels:
      app: achatnews-enterprise
  template:
    metadata:
      labels:
        app: achatnews-enterprise
    spec:
      containers:
      - name: achatnews-enterprise
        image: achatnews/enterprise:latest
        ports:
        - containerPort: 3000
        env:
        - name: NODE_ENV
          value: "production"
        - name: MONGODB_URI
          valueFrom:
            secretKeyRef:
              name: mongodb-secret
              key: uri
        resources:
          requests:
            memory: "512Mi"
            cpu: "250m"
          limits:
            memory: "1Gi"
            cpu: "500m"
        livenessProbe:
          httpGet:
            path: /health
            port: 3000
          initialDelaySeconds: 30
          periodSeconds: 10
        readinessProbe:
          httpGet:
            path: /ready
            port: 3000
          initialDelaySeconds: 5
          periodSeconds: 5
```

Ces bonnes pratiques garantissent une implémentation enterprise robuste, sécurisée et évolutive pour la plateforme AchatNews. 