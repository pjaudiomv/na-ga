/**
 * Georgia Counties with Service Bodies using BMLT Query Client
 * 
 * This script retrieves all counties (location_sub_province) for the Georgia Region
 * (service body 57) with their corresponding service body information.
 */

import { BmltClient, MeetingQueryBuilder } from '../bmlt-query-client/dist/app.js';

// Initialize client with the SEZF server
const client = new BmltClient({
  rootServerURL: 'https://bmlt.sezf.org/main_server'
});

interface CountyServiceBodyInfo {
  county: string;
  serviceBodyId: string;
  serviceBodyName: string;
  meetingCount: number;
}

interface ServiceBodyLookup {
  [id: string]: string;
}

async function getGeorgiaCountiesWithServiceBodies(): Promise<CountyServiceBodyInfo[]> {
  try {
    console.log('🔍 Fetching Georgia Region meetings and service bodies...\n');

    // Get all service bodies to create a lookup map
    const serviceBodies = await client.getServiceBodies();
    const serviceBodyLookup: ServiceBodyLookup = {};
    
    serviceBodies.forEach(sb => {
      serviceBodyLookup[sb.id] = sb.name;
    });

    console.log(`📋 Found ${serviceBodies.length} service bodies`);

    // Get all meetings from Georgia Region (57) and its child service bodies
    const meetings = await client.searchMeetings({
      services: [57], // Georgia Region
      recursive: true,   // Include child service bodies
      data_field_key: ['location_sub_province', 'service_body_bigint'].join(',')
    });

    console.log(`🎯 Found ${meetings.length} meetings in Georgia Region\n`);

    // Group meetings by county and service body
    const countyServiceBodyMap = new Map<string, CountyServiceBodyInfo>();

    meetings.forEach(meeting => {
      const county = meeting.location_sub_province || '(Empty County)';
      const serviceBodyId = meeting.service_body_bigint;
      const key = `${county}-${serviceBodyId}`;

      if (countyServiceBodyMap.has(key)) {
        countyServiceBodyMap.get(key)!.meetingCount++;
      } else {
        countyServiceBodyMap.set(key, {
          county,
          serviceBodyId: serviceBodyId.toString(),
          serviceBodyName: serviceBodyLookup[serviceBodyId] || 'Unknown',
          meetingCount: 1
        });
      }
    });

    // Convert to array and sort
    const results = Array.from(countyServiceBodyMap.values())
      .sort((a, b) => {
        // Sort by county first, then by service body name
        if (a.county !== b.county) {
          return a.county.localeCompare(b.county);
        }
        return a.serviceBodyName.localeCompare(b.serviceBodyName);
      });

    return results;

  } catch (error) {
    console.error('❌ Error fetching data:', error);
    throw error;
  }
}

function displayResults(results: CountyServiceBodyInfo[]): void {
  console.log('📊 Georgia Counties with Service Bodies:\n');
  
  // Calculate column widths for better formatting
  const maxCountyWidth = Math.max(20, Math.max(...results.map(r => r.county.length)));
  const maxServiceBodyNameWidth = Math.max(35, Math.max(...results.map(r => r.serviceBodyName.length)));

  // Print header
  const header = `${'County'.padEnd(maxCountyWidth)} | ${'ID'.padEnd(3)} | ${'Service Body Name'.padEnd(maxServiceBodyNameWidth)} | Count`;
  console.log(header);
  console.log('-'.repeat(header.length));

  // Print data
  results.forEach(result => {
    const line = `${result.county.padEnd(maxCountyWidth)} | ${result.serviceBodyId.padEnd(3)} | ${result.serviceBodyName.padEnd(maxServiceBodyNameWidth)} | ${result.meetingCount}`;
    console.log(line);
  });

  console.log(`\n📈 Summary:`);
  console.log(`   Total unique county-service body combinations: ${results.length}`);
  console.log(`   Total unique counties: ${new Set(results.map(r => r.county)).size}`);
  console.log(`   Total unique service bodies: ${new Set(results.map(r => r.serviceBodyId)).size}`);
  console.log(`   Total meetings: ${results.reduce((sum, r) => sum + r.meetingCount, 0)}`);
}

function generateCSV(results: CountyServiceBodyInfo[]): string {
  const csvHeader = 'County,Service Body ID,Service Body Name,Meeting Count\n';
  const csvRows = results.map(result => 
    `"${result.county}","${result.serviceBodyId}","${result.serviceBodyName}","${result.meetingCount}"`
  ).join('\n');
  
  return csvHeader + csvRows;
}

async function main() {
  try {
    console.log('🚀 Georgia Counties with Service Bodies Report\n');
    console.log('Using BMLT Query Client to fetch data from https://bmlt.sezf.org/main_server/\n');

    const results = await getGeorgiaCountiesWithServiceBodies();
    
    displayResults(results);

    // Optionally save to CSV
    const csv = generateCSV(results);
    console.log('\n💾 CSV data generated (you can save this to a file if needed)');
    
    // Show top counties by meeting count
    console.log('\n🏆 Top 10 Counties by Meeting Count:');
    const topCounties = results
      .reduce((acc, curr) => {
        const existing = acc.find(item => item.county === curr.county);
        if (existing) {
          existing.meetingCount += curr.meetingCount;
        } else {
          acc.push({ county: curr.county, meetingCount: curr.meetingCount });
        }
        return acc;
      }, [] as { county: string; meetingCount: number }[])
      .sort((a, b) => b.meetingCount - a.meetingCount)
      .slice(0, 10);

    topCounties.forEach((item, index) => {
      console.log(`   ${index + 1}. ${item.county}: ${item.meetingCount} meetings`);
    });

  } catch (error) {
    console.error('💥 Failed to generate report:', error);
    process.exit(1);
  }
}

// Run the main function
if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(console.error);
}

export { getGeorgiaCountiesWithServiceBodies, displayResults, generateCSV };