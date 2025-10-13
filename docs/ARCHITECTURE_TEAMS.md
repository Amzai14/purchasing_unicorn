# Architecture Système de Gestion des Utilisateurs et Équipes

## Vue d'ensemble

Ce document décrit l'architecture complète du système de gestion avancée des utilisateurs et équipes pour le SaaS premium AchatNews, conçu pour les grands comptes (COVEA, Orange, Bouygues, etc.).

## Schéma de l'Architecture Globale

```mermaid
graph TB
    subgraph "Frontend (Next.js 15)"
        UI[Interface Utilisateur]
        Admin[Interface Admin]
        Auth[Authentification]
    end

    subgraph "API Layer (Next.js API Routes)"
        UserAPI[API Users]
        TeamAPI[API Teams]
        CollectionAPI[API Collections]
        AuditAPI[API Audit]
        AuthAPI[API Auth]
    end

    subgraph "Services Layer"
        UserService[User Service]
        TeamService[Team Service]
        CollectionService[Collection Service]
        AuditService[Audit Service]
        EmailService[Email Service]
    end

    subgraph "Data Layer (MongoDB)"
        User[(User)]
        Team[(Team)]
        Collection[(Collection)]
        Session[(Session)]
        APIToken[(APIToken)]
        AuditLog[(AuditLog)]
    end

    subgraph "External Services"
        Stripe[Stripe]
        SendGrid[SendGrid]
        SSO[SSO/SAML]
    end

    UI --> UserAPI
    UI --> TeamAPI
    UI --> CollectionAPI
    Admin --> AuditAPI
    Auth --> AuthAPI

    UserAPI --> UserService
    TeamAPI --> TeamService
    CollectionAPI --> CollectionService
    AuditAPI --> AuditService

    UserService --> User
    TeamService --> Team
    CollectionService --> Collection
    AuditService --> AuditLog

    UserService --> EmailService
    TeamService --> EmailService
    EmailService --> SendGrid

    UserService --> Stripe
    TeamService --> Stripe

    User --> Session
    User --> APIToken
```

## Modèles de Données

### Schéma des Relations

```mermaid
erDiagram
    User {
        ObjectId _id
        String email
        String password
        String firstName
        String lastName
        String company
        String role
        Object preferences
        Object quotas
        Object usage
        String subscriptionId
        String stripeCustomerId
        String subscriptionStatus
        String subscriptionPlan
        Boolean twoFactorEnabled
        String twoFactorSecret
        Array backupCodes
        Date lastLogin
        Date lastActivity
        Number loginCount
        Number failedLoginAttempts
        Date lockedUntil
        Boolean emailVerified
        String status
        Date createdAt
        Date updatedAt
    }

    Team {
        ObjectId _id
        String name
        String description
        String slug
        ObjectId owner
        Array members
        Array collections
        Array invitations
        Object settings
        Object quotas
        Object usage
        Object company
        String subscriptionId
        String stripeCustomerId
        String subscriptionStatus
        String subscriptionPlan
        String status
        Date lastActivity
        Array tags
        Date createdAt
        Date updatedAt
    }

    Collection {
        ObjectId _id
        String name
        String description
        String slug
        ObjectId owner
        ObjectId team
        Array articles
        Object sharing
        Object settings
        Array tags
        String category
        String priority
        Object stats
        Object newsletter
        String status
        String visibility
        Date createdAt
        Date updatedAt
    }

    Session {
        ObjectId _id
        String sessionId
        ObjectId user
        ObjectId activeTeam
        String token
        String tokenHash
        Object security
        Object permissions
        Object settings
        Object activity
        String status
        Object metadata
        Date expiresAt
        Date createdAt
        Date updatedAt
    }

    APIToken {
        ObjectId _id
        String name
        String description
        ObjectId owner
        ObjectId team
        String token
        String tokenHash
        String tokenPrefix
        Object permissions
        Object limits
        Object usage
        String status
        Date lastActivity
        Array ipWhitelist
        String userAgent
        Object createdFrom
        Date createdAt
        Date updatedAt
    }

    AuditLog {
        ObjectId _id
        String action
        ObjectId actor
        Object resource
        ObjectId team
        Object details
        Object security
        String riskLevel
        String status
        Object error
        Date timestamp
        Number duration
        Array tags
        Object analytics
        Object compliance
        Date createdAt
    }

    User ||--o{ Team : "owns"
    User ||--o{ Team : "member_of"
    User ||--o{ Collection : "owns"
    User ||--o{ Session : "has"
    User ||--o{ APIToken : "owns"
    User ||--o{ AuditLog : "performs"
    
    Team ||--o{ Collection : "contains"
    Team ||--o{ User : "has_members"
    Team ||--o{ APIToken : "has"
    Team ||--o{ AuditLog : "involves"
    
    Collection ||--o{ User : "shared_with"
    Collection ||--o{ Team : "shared_with"
```

## Flux d'Authentification et Sessions

```mermaid
sequenceDiagram
    participant U as Utilisateur
    participant UI as Interface
    participant API as API Auth
    participant S as Session Service
    participant DB as MongoDB
    participant AL as Audit Log

    U->>UI: Connexion
    UI->>API: POST /api/auth/login
    API->>DB: Vérifier utilisateur
    DB-->>API: Données utilisateur
    API->>S: Créer session
    S->>DB: Sauvegarder session
    S-->>API: Token session
    API->>AL: Log connexion
    AL->>DB: Sauvegarder log
    API-->>UI: Token + données utilisateur
    UI-->>U: Redirection dashboard
```

## Flux de Gestion des Équipes

```mermaid
sequenceDiagram
    participant U as Utilisateur
    participant UI as Interface
    participant API as API Teams
    participant TS as Team Service
    participant DB as MongoDB
    participant ES as Email Service
    participant AL as Audit Log

    U->>UI: Créer équipe
    UI->>API: POST /api/teams
    API->>TS: createTeam()
    TS->>DB: Créer équipe
    TS->>DB: Mettre à jour utilisateur
    TS->>AL: Log création équipe
    AL->>DB: Sauvegarder log
    TS-->>API: Équipe créée
    API-->>UI: Confirmation
    UI-->>U: Redirection équipe

    U->>UI: Inviter membre
    UI->>API: POST /api/teams/[id]/invitations
    API->>TS: createTeamInvitation()
    TS->>DB: Créer invitation
    TS->>ES: Envoyer email
    ES->>DB: Log email
    TS->>AL: Log invitation
    AL->>DB: Sauvegarder log
    TS-->>API: Invitation créée
    API-->>UI: Confirmation
    UI-->>U: Message succès
```

## Système de Permissions

```mermaid
graph TD
    subgraph "Hiérarchie des Rôles"
        SuperAdmin[Super Admin]
        Admin[Admin]
        DSI[DSI]
        Manager[Manager]
        User[User]
    end

    subgraph "Rôles Équipe"
        Owner[Owner]
        TeamAdmin[Admin]
        Member[Member]
        Viewer[Viewer]
    end

    subgraph "Permissions Collections"
        View[View]
        Comment[Comment]
        Edit[Edit]
        Admin[Admin]
    end

    SuperAdmin --> Admin
    Admin --> DSI
    DSI --> Manager
    Manager --> User

    Owner --> TeamAdmin
    TeamAdmin --> Member
    Member --> Viewer

    Admin --> View
    View --> Comment
    Comment --> Edit
    Edit --> Admin
```

## Gestion des Quotas et Limitations

```mermaid
graph LR
    subgraph "Quotas Utilisateur"
        UQ1[Articles/jour]
        UQ2[Collections]
        UQ3[API calls/jour]
        UQ4[Stockage GB]
    end

    subgraph "Quotas Équipe"
        TQ1[Articles/jour]
        TQ2[Collections]
        TQ3[Membres max]
        TQ4[API calls/jour]
    end

    subgraph "Vérifications"
        V1[Usage actuel]
        V2[Limites]
        V3[Alertes]
    end

    UQ1 --> V1
    UQ2 --> V1
    UQ3 --> V1
    UQ4 --> V1

    TQ1 --> V1
    TQ2 --> V1
    TQ3 --> V1
    TQ4 --> V1

    V1 --> V2
    V2 --> V3
```

## Système d'Audit et Conformité

```mermaid
graph TB
    subgraph "Sources d'Audit"
        A1[Authentification]
        A2[Gestion Utilisateurs]
        A3[Gestion Équipes]
        A4[Gestion Collections]
        A5[API Calls]
        A6[Sécurité]
    end

    subgraph "Traitement"
        P1[Validation]
        P2[Enrichissement]
        P3[Classification]
        P4[Stockage]
    end

    subgraph "Rétention"
        R1[30 jours]
        R2[90 jours]
        R3[1 an]
        R4[7 ans]
        R5[Permanent]
    end

    A1 --> P1
    A2 --> P1
    A3 --> P1
    A4 --> P1
    A5 --> P1
    A6 --> P1

    P1 --> P2
    P2 --> P3
    P3 --> P4

    P4 --> R1
    P4 --> R2
    P4 --> R3
    P4 --> R4
    P4 --> R5
```

## Sécurité et Conformité

### Mesures de Sécurité

1. **Authentification**
   - Hashage bcrypt des mots de passe
   - Sessions sécurisées avec JWT
   - 2FA optionnel (préparé)
   - Verrouillage après échecs multiples

2. **Autorisation**
   - RBAC (Role-Based Access Control)
   - Permissions granulaires
   - Vérification multi-niveaux

3. **Audit et Monitoring**
   - Logs complets de toutes les actions
   - Détection d'anomalies
   - Alertes de sécurité
   - Conformité RGPD

4. **Protection des Données**
   - Chiffrement en transit et au repos
   - Isolation multi-tenant
   - Sauvegarde sécurisée
   - Suppression sécurisée

### Conformité

- **RGPD** : Gestion des droits, portabilité, suppression
- **SOC 2** : Contrôles de sécurité
- **ISO 27001** : Gestion de la sécurité de l'information
- **Certifications** : Préparation pour certifications sectorielles

## Performance et Scalabilité

### Optimisations

1. **Base de données**
   - Index optimisés
   - Requêtes agrégées
   - Pagination intelligente
   - Cache Redis (préparé)

2. **API**
   - Rate limiting
   - Compression
   - Cache HTTP
   - CDN pour assets

3. **Monitoring**
   - Métriques temps réel
   - Alertes automatiques
   - Logs structurés
   - Traçabilité complète

### Scalabilité

- **Horizontal** : Réplication MongoDB
- **Vertical** : Optimisation requêtes
- **Cache** : Redis pour sessions
- **CDN** : Distribution géographique

## Évolutivité

### Préparations Futures

1. **SSO/SAML/SCIM**
   - Structure prête
   - Champs réservés
   - Intégration facile

2. **Multi-tenant Avancé**
   - Isolation complète
   - Personnalisation par tenant
   - White-label

3. **API Externe**
   - Tokens API
   - Documentation OpenAPI
   - Rate limiting
   - Webhooks

4. **Intégrations**
   - Slack/Teams
   - Zapier
   - API REST complète
   - GraphQL (optionnel)

## Tests et Qualité

### Stratégie de Tests

1. **Tests Unitaires**
   - Services métier
   - Modèles de données
   - Utilitaires

2. **Tests d'Intégration**
   - APIs REST
   - Base de données
   - Services externes

3. **Tests E2E**
   - Flux utilisateur
   - Scénarios critiques
   - Performance

4. **Tests de Sécurité**
   - Injection
   - XSS
   - CSRF
   - Authentification

## Déploiement et DevOps

### Pipeline CI/CD

```mermaid
graph LR
    subgraph "Développement"
        D1[Code]
        D2[Tests]
        D3[Review]
    end

    subgraph "Staging"
        S1[Build]
        S2[Deploy]
        S3[Tests]
    end

    subgraph "Production"
        P1[Deploy]
        P2[Monitoring]
        P3[Backup]
    end

    D1 --> D2
    D2 --> D3
    D3 --> S1
    S1 --> S2
    S2 --> S3
    S3 --> P1
    P1 --> P2
    P2 --> P3
```

### Monitoring

- **Application** : Métriques temps réel
- **Infrastructure** : CPU, mémoire, réseau
- **Base de données** : Performance, connexions
- **Sécurité** : Tentatives d'intrusion, anomalies
- **Business** : Utilisateurs actifs, conversions

## Conclusion

Cette architecture fournit une base solide et évolutive pour un SaaS premium destiné aux grands comptes, avec :

- **Sécurité** : Multi-niveaux, audit complet
- **Scalabilité** : Performance optimisée, croissance
- **Conformité** : RGPD, certifications
- **Maintenabilité** : Code modulaire, tests
- **Évolutivité** : Préparé pour futures fonctionnalités

L'architecture respecte les meilleures pratiques de l'industrie et est conçue pour supporter la croissance et les exigences des entreprises de grande taille. 