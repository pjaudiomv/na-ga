# Georgia Counties and Service Bodies Analysis

This directory contains tools and data for analyzing Georgia Region (service body 57) counties and their corresponding service bodies from the BMLT SEZF server (https://bmlt.sezf.org/main_server/).

## Files

### Scripts and Tools

- **`georgia_counties.js`** - Main Node.js script using the BMLT Query Client library
- **`georgia_counties.ts`** - TypeScript version of the main script
- **`georgia_counties.php`** - Simple PHP script using native HTTP and JSON functions ⭐
- **`georgia_counties_command.sh`** - Bash script using curl and jq for command-line analysis
- **`one_liner.txt`** - Single-line commands for quick data retrieval

### Data Files

- **`georgia_counties_service_bodies.csv`** - CSV export of all counties with service body details
- **`georgia_counties_service_bodies.md`** - Detailed Markdown report with analysis
- **`counties.txt`** - Raw text output from initial data gathering

## Usage

### Using PHP (Simplest)

```bash
# Run the PHP version (recommended for simplicity)
php georgia_counties.php

# The script will:
# 1. Fetch all service bodies from the server
# 2. Get meetings for Georgia Region (57) and child service bodies
# 3. Group by county and service body
# 4. Display formatted results with statistics
# 5. Save results to CSV file
```

### Using the BMLT Query Client

```bash
# Run the JavaScript version
node georgia_counties.js

# The script will:
# 1. Fetch all service bodies from the server
# 2. Get meetings for Georgia Region (57) and child service bodies
# 3. Group by county and service body
# 4. Display formatted results with statistics
# 5. Save results to CSV file
```

### Using the Shell Script

```bash
# Run the bash version
./georgia_counties_command.sh

# This uses curl and jq to:
# 1. Call the BMLT API directly
# 2. Cross-reference service body IDs with names
# 3. Format as a readable table
```

### Using One-Liners

```bash
# Copy commands from one_liner.txt for direct execution
cat one_liner.txt
```

## Key Findings

- **86 unique counties** served by Georgia Region
- **21 different service bodies** provide coverage
- **672 total meetings** across all counties
- **Top counties by meeting count:**
  1. DeKalb: 80 meetings
  2. Fulton: 80 meetings  
  3. Chatham: 37 meetings
  4. Gwinnett: 28 meetings
  5. Cobb: 26 meetings

## API Endpoints Used

### Primary Data Sources
- **GetSearchResults**: `?switcher=GetSearchResults&services=57&recursive=1&data_field_key=location_sub_province,service_body_bigint`
- **GetServiceBodies**: `?switcher=GetServiceBodies`

### Server
- **Base URL**: https://bmlt.sezf.org/main_server/client_interface/json/

## Requirements

### For JavaScript/TypeScript versions
- Node.js 18+ 
- Access to `../bmlt-query-client/dist/app.js` (BMLT Query Client library)

### For Shell script versions
- curl
- jq
- column (for formatting)

## Output Formats

- **Console**: Formatted table with statistics
- **CSV**: Spreadsheet-compatible export
- **JSON**: Raw data structures (via BMLT Query Client)

## Geographic Coverage

The Georgia Region covers counties in:
- **Georgia** (primary state)
- **South Carolina** (border counties like Aiken, Barnwell)
- **Mixed areas** (some meetings without specified counties)

Service bodies range from major metropolitan areas (Atlanta, Savannah) to smaller rural regions throughout the state.