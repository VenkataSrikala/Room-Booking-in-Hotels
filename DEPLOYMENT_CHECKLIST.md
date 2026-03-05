# Deployment Checklist

Use this checklist when deploying the Hotel Room Booking System to production.

## Pre-Deployment

### Code Quality
- [ ] All tests passing (`npm test`)
- [ ] No TypeScript errors (`npm run build`)
- [ ] Code linted (`npm run lint`)
- [ ] Code formatted (`npm run format`)

### Configuration
- [ ] Production `.env` file created
- [ ] Database credentials configured
- [ ] Redis credentials configured (if using)
- [ ] All secrets stored securely (not in code)
- [ ] `NODE_ENV=production` set

### Database
- [ ] Production database created
- [ ] Database migrations run successfully
- [ ] Database backups configured
- [ ] Connection pooling configured appropriately
- [ ] Database indexes verified

### Security
- [ ] Environment variables secured
- [ ] Database credentials rotated
- [ ] HTTPS/TLS enabled
- [ ] CORS configured for production domains
- [ ] Rate limiting implemented (if needed)
- [ ] Input validation verified
- [ ] SQL injection prevention verified (parameterized queries)

## Deployment Steps

### 1. Build Application
```bash
npm run build
```

Verify `dist/` directory is created with compiled JavaScript.

### 2. Install Production Dependencies
```bash
npm ci --production
```

### 3. Run Database Migrations
```bash
npm run migrate
```

Verify all 5 migrations complete successfully.

### 4. Start Application
```bash
NODE_ENV=production npm start
```

Or use a process manager:
```bash
pm2 start dist/index.js --name hotel-booking
```

### 5. Verify Health Check
```bash
curl https://your-domain.com/health
```

Expected response:
```json
{
  "status": "ok",
  "database": "connected",
  "timestamp": "2024-03-04T10:30:00.000Z"
}
```

## Post-Deployment

### Smoke Tests
- [ ] Health endpoint responds
- [ ] Can add a room
- [ ] Can search for rooms
- [ ] Can create a booking
- [ ] Can retrieve a booking
- [ ] Can cancel a booking
- [ ] Error handling works correctly

### Monitoring
- [ ] Application logs configured
- [ ] Error tracking setup (e.g., Sentry)
- [ ] Performance monitoring setup
- [ ] Database monitoring enabled
- [ ] Alerts configured for critical errors

### Documentation
- [ ] API documentation published
- [ ] Deployment runbook created
- [ ] Rollback procedure documented
- [ ] On-call procedures documented

## Environment-Specific Configuration

### Development
```env
NODE_ENV=development
PORT=3000
DB_HOST=localhost
LOG_LEVEL=debug
```

### Staging
```env
NODE_ENV=staging
PORT=3000
DB_HOST=staging-db.example.com
LOG_LEVEL=info
```

### Production
```env
NODE_ENV=production
PORT=3000
DB_HOST=prod-db.example.com
LOG_LEVEL=warn
```

## Rollback Procedure

If deployment fails:

1. Stop the application
   ```bash
   pm2 stop hotel-booking
   ```

2. Rollback database migrations (if needed)
   ```bash
   npm run migrate:rollback
   ```

3. Restore previous version
   ```bash
   git checkout <previous-tag>
   npm ci --production
   npm run build
   ```

4. Restart application
   ```bash
   pm2 restart hotel-booking
   ```

5. Verify health check

## Performance Optimization

### Before Production
- [ ] Database indexes optimized
- [ ] Connection pool size tuned
- [ ] Query performance tested
- [ ] Load testing completed
- [ ] Memory usage profiled

### Optional Enhancements
- [ ] Redis caching enabled
- [ ] CDN configured for static assets
- [ ] Database read replicas setup
- [ ] Horizontal scaling configured

## Monitoring Checklist

### Application Metrics
- [ ] Request rate
- [ ] Response time (p50, p95, p99)
- [ ] Error rate
- [ ] Active connections
- [ ] Memory usage
- [ ] CPU usage

### Business Metrics
- [ ] Bookings created per hour
- [ ] Booking success rate
- [ ] Search queries per minute
- [ ] Average booking value
- [ ] Cancellation rate

### Database Metrics
- [ ] Connection pool usage
- [ ] Query execution time
- [ ] Slow query log enabled
- [ ] Deadlock monitoring
- [ ] Disk usage

## Backup Strategy

### Database Backups
- [ ] Daily automated backups
- [ ] Backup retention policy (30 days)
- [ ] Backup restoration tested
- [ ] Point-in-time recovery enabled

### Application Backups
- [ ] Code repository backed up
- [ ] Configuration files backed up
- [ ] Environment variables documented

## Disaster Recovery

### Recovery Time Objective (RTO)
Target: 1 hour

### Recovery Point Objective (RPO)
Target: 15 minutes

### DR Procedures
1. Restore database from latest backup
2. Deploy application from repository
3. Configure environment variables
4. Run health checks
5. Verify functionality

## Scaling Considerations

### Vertical Scaling
- Increase server resources (CPU, RAM)
- Optimize database configuration
- Tune connection pool settings

### Horizontal Scaling
- Deploy multiple application instances
- Setup load balancer
- Configure session management
- Ensure stateless application design

## Security Hardening

### Application Security
- [ ] Helmet.js configured
- [ ] CORS properly configured
- [ ] Rate limiting enabled
- [ ] Request size limits set
- [ ] Security headers configured

### Database Security
- [ ] Database firewall rules
- [ ] Encrypted connections (SSL/TLS)
- [ ] Principle of least privilege
- [ ] Regular security audits

### Infrastructure Security
- [ ] Server hardening completed
- [ ] Firewall configured
- [ ] SSH key-based authentication
- [ ] Regular security updates
- [ ] Intrusion detection enabled

## Compliance

### Data Protection
- [ ] GDPR compliance reviewed (if applicable)
- [ ] Data retention policy implemented
- [ ] User data encryption at rest
- [ ] User data encryption in transit
- [ ] Privacy policy published

### Audit Trail
- [ ] All changes logged to audit_log table
- [ ] User actions tracked
- [ ] Admin actions logged
- [ ] Log retention policy defined

## Support

### Documentation
- [ ] API documentation available
- [ ] Troubleshooting guide created
- [ ] FAQ documented
- [ ] Contact information published

### Incident Response
- [ ] On-call rotation defined
- [ ] Escalation procedures documented
- [ ] Incident response playbook created
- [ ] Post-mortem template prepared

## Sign-Off

- [ ] Development team approval
- [ ] QA team approval
- [ ] Security team approval
- [ ] Operations team approval
- [ ] Product owner approval

---

**Deployment Date:** _______________  
**Deployed By:** _______________  
**Version:** _______________  
**Environment:** _______________
