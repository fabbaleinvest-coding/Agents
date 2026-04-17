#!/bin/bash
# Regenerah Vocal Agents - Quick Start Script

set -e

echo "============================================"
echo "  REGENERAH VOCAL AGENTS"
echo "  Human Personalized Health"
echo "============================================"
echo ""

# Check for .env
if [ ! -f .env ]; then
  echo "Creating .env from template..."
  cp .env.example .env
  echo "⚠️  Please fill in .env with your API keys before starting."
  echo "Required: OPENAI_API_KEY, ELEVENLABS_API_KEY, TELNYX_API_KEY, JWT_SECRET"
  exit 1
fi

# Install backend deps
echo "📦 Installing backend dependencies..."
cd backend && npm install && cd ..

# Install frontend deps
echo "📦 Installing frontend dependencies..."
cd frontend && npm install && cd ..

echo ""
echo "✅ Dependencies installed!"
echo ""
echo "Start development servers:"
echo "  Backend:  cd backend && npm run dev"
echo "  Frontend: cd frontend && npm run dev"
echo ""
echo "Or with Docker:"
echo "  docker-compose up -d"
echo ""
echo "  Frontend: http://localhost:3000"
echo "  Backend:  http://localhost:3001"
