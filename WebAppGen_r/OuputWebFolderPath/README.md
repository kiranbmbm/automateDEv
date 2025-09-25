# Generated Web Application

## Project Structure
- `frontend/`: React TypeScript application
- `backend/`: ASP.NET Core Web API
- `docker-compose.yml`: MongoDB configuration

## Getting Started

### Frontend
1. Navigate to the frontend directory:
   ```
   cd frontend
   npm install
   npm start
   ```

### Backend
1. Navigate to the backend directory:
   ```
   cd backend
   dotnet restore
   dotnet run
   ```

### Database
1. Start MongoDB:
   ```
   docker-compose up -d
   ```