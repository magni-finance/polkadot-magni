#!/bin/bash

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${YELLOW}🧪 Running Price Utils Tests with Mocha & Chai${NC}\n"

# Install dependencies if needed
if [ ! -d "node_modules" ]; then
    echo -e "${YELLOW}Installing dependencies...${NC}"
    pnpm install
fi

# Build the package
echo -e "${YELLOW}Building package...${NC}"
pnpm run build

# Run tests
echo -e "\n${YELLOW}Running unit tests...${NC}"
pnpm run test

# Check if coverage flag is passed
if [ "$1" == "--coverage" ]; then
    echo -e "\n${YELLOW}Running tests with coverage...${NC}"
    pnpm run test:coverage
    echo -e "\n${GREEN}✅ Coverage report generated in ./coverage${NC}"
fi

# Run integration tests if --integration flag is passed
if [ "$1" == "--integration" ]; then
    echo -e "\n${YELLOW}Running integration tests (requires API access)...${NC}"
    INTEGRATION_TEST=true pnpm run test -- --grep "Integration"
fi

echo -e "\n${GREEN}✅ Test run complete!${NC}"