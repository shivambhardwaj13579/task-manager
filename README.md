To run whis file you have to run this command one by one


``` bash
cd backend && npm install
cp .env.example .env
cd ..
cd frontend && npm install
cp .env.example .env
```


backend env 

```
PORT=5000
MONGODB_URL=your_mongodb_url
JWT_SECRET=SECRET_KEY
```

rights of the admin and members

| Action | Admin | Member |
|--------|-------|--------|
| Create project | ✅ | ❌ |
| View own projects | ✅ | ✅ |
| Create task | ✅ | ❌ |
| Assign task | ✅ | ❌ |
| Update task (all fields) | ✅ | ❌ |
| Update task status | ✅ | ✅ (own tasks only) |
| Delete task/project | ✅ | ❌ |
| View all users | ✅ | ❌ |