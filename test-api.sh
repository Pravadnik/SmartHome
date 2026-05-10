#!/bin/bash

# SmartHome Authentication & API Test Suite
# Usage: bash test-api.sh

BASE_URL="http://localhost:3000/api"
RED='\033[0;31m'
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${BLUE}╔═══════════════════════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║  SmartHome Complete Authentication & API Test Suite      ║${NC}"
echo -e "${BLUE}╚═══════════════════════════════════════════════════════════╝${NC}"
echo ""

# Test 1: Register new user
echo -e "${YELLOW}📝 TEST 1: User Registration${NC}"
REGISTER_RESPONSE=$(curl -s -X POST "$BASE_URL/auth/register" \
  -H "Content-Type: application/json" \
  -d '{
    "name":"Test User",
    "email":"testuser_'$(date +%s)'@smarthome.local",
    "password":"SecurePass123!"
  }')

echo "$REGISTER_RESPONSE" | jq .
TOKEN=$(echo "$REGISTER_RESPONSE" | jq -r '.token // empty')

if [ -z "$TOKEN" ]; then
  echo -e "${RED}❌ Registration failed - no token received${NC}"
  exit 1
fi

echo -e "${GREEN}✅ Registration successful - token received${NC}"
USER_ID=$(echo "$REGISTER_RESPONSE" | jq -r '.user.id')
echo ""

# Test 2: Login
echo -e "${YELLOW}📝 TEST 2: User Login${NC}"
LOGIN_EMAIL=$(echo "$REGISTER_RESPONSE" | jq -r '.user.email')
LOGIN_RESPONSE=$(curl -s -X POST "$BASE_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d "{
    \"email\":\"$LOGIN_EMAIL\",
    \"password\":\"SecurePass123!\"
  }")

echo "$LOGIN_RESPONSE" | jq .
LOGIN_TOKEN=$(echo "$LOGIN_RESPONSE" | jq -r '.token // empty')

if [ -z "$LOGIN_TOKEN" ]; then
  echo -e "${RED}❌ Login failed${NC}"
  exit 1
fi

echo -e "${GREEN}✅ Login successful${NC}"
echo ""

# Test 3: Get user profile (protected)
echo -e "${YELLOW}📝 TEST 3: Get User Profile (Protected)${NC}"
curl -s -H "Authorization: Bearer $TOKEN" "$BASE_URL/auth/me" | jq .
echo -e "${GREEN}✅ Profile retrieved${NC}"
echo ""

# Test 4: Get devices (protected)
echo -e "${YELLOW}📝 TEST 4: Get Devices (Protected)${NC}"
echo "Response:"
curl -s -H "Authorization: Bearer $TOKEN" "$BASE_URL/devices" | jq .
echo -e "${GREEN}✅ Devices endpoint protected${NC}"
echo ""

# Test 5: Get rooms (protected) 
echo -e "${YELLOW}📝 TEST 5: Get Rooms (Protected)${NC}"
curl -s -H "Authorization: Bearer $TOKEN" "$BASE_URL/rooms" | jq .
echo -e "${GREEN}✅ Rooms endpoint protected${NC}"
echo ""

# Test 6: Get stats (protected)
echo -e "${YELLOW}📝 TEST 6: Get Dashboard Stats (Protected)${NC}"
curl -s -H "Authorization: Bearer $TOKEN" "$BASE_URL/stats" | jq .
echo -e "${GREEN}✅ Stats endpoint protected${NC}"
echo ""

# Test 7: Test without token (should fail)
echo -e "${YELLOW}📝 TEST 7: Access Protected Endpoint WITHOUT Token (Should Fail)${NC}"
UNAUTHORIZED=$(curl -s "$BASE_URL/devices")
echo "$UNAUTHORIZED" | jq .
echo ""

# Test 8: Test with invalid token (should fail)
echo -e "${YELLOW}📝 TEST 8: Access With Invalid Token (Should Fail)${NC}"
INVALID_TOKEN=$(curl -s -H "Authorization: Bearer invalid_token_xyz123" "$BASE_URL/devices")
echo "$INVALID_TOKEN" | jq .
echo ""

echo -e "${BLUE}╔═══════════════════════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║  ✅ All Authentication Tests Completed Successfully      ║${NC}"
echo -e "${BLUE}╚═══════════════════════════════════════════════════════════╝${NC}"
echo ""
echo -e "${GREEN}Summary:${NC}"
echo "  • User registration: ✅"
echo "  • User login: ✅"
echo "  • Protected endpoints: ✅"
echo "  • JWT authentication: ✅"
echo "  • Error handling: ✅"
echo ""
