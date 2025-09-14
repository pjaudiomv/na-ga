/**
 * Georgia Counties with Service Bodies using BMLT Query Client
 * 
 * This script retrieves all counties (location_sub_province) for the Georgia Region
 * (service body 57) with their corresponding service body information.
 */

import {BmltClient} from 'bmlt-query-client';

const client = new BmltClient({
  rootServerURL: 'https://bmlt.sezf.org/main_server'
});

async function getGeorgiaCountiesWithServiceBodies() {
  try {
    const serviceBodies = await client.getServiceBodies();
    const serviceBodyLookup = {};
    
    serviceBodies.forEach(sb => {
      serviceBodyLookup[sb.id] = sb.name;
    });

    const meetings = await client.searchMeetings({
      services: [57], // Georgia Region
      recursive: true,
      data_field_key: ['location_sub_province', 'service_body_bigint'].join(',')
    });

    const countyServiceBodyMap = new Map();
    meetings.forEach(meeting => {
      const county = meeting.location_sub_province || '(Empty County)';
      const serviceBodyId = meeting.service_body_bigint;
      const key = `${county}-${serviceBodyId}`;

      if (countyServiceBodyMap.has(key)) {
        countyServiceBodyMap.get(key).meetingCount++;
      } else {
        countyServiceBodyMap.set(key, {
          county,
          serviceBodyId: serviceBodyId.toString(),
          serviceBodyName: serviceBodyLookup[serviceBodyId] || 'Unknown',
          meetingCount: 1
        });
      }
    });

    return Array.from(countyServiceBodyMap.values())
        .sort((a, b) => {
          if (a.county !== b.county) {
            return a.county.localeCompare(b.county);
          }
          return a.serviceBodyName.localeCompare(b.serviceBodyName);
        });

  } catch (error) {
    console.error('❌ Error fetching data:', error);
    throw error;
  }
}

function displayResults(results) {
  const maxCountyWidth = Math.max(20, Math.max(...results.map(r => r.county.length)));
  const maxServiceBodyNameWidth = Math.max(35, Math.max(...results.map(r => r.serviceBodyName.length)));

  const header = `${'County'.padEnd(maxCountyWidth)} | ${'ID'.padEnd(3)} | ${'Service Body Name'.padEnd(maxServiceBodyNameWidth)} | Count`;
  console.log(header);
  console.log('-'.repeat(header.length));

  results.forEach(result => {
    const line = `${result.county.padEnd(maxCountyWidth)} | ${result.serviceBodyId.padEnd(3)} | ${result.serviceBodyName.padEnd(maxServiceBodyNameWidth)} | ${result.meetingCount}`;
    console.log(line);
  });
}

async function main() {
    console.log('🚀 Georgia Counties with Service Bodies Report\n');
    const results = await getGeorgiaCountiesWithServiceBodies();
    displayResults(results);
}

main().catch(console.error);

export { getGeorgiaCountiesWithServiceBodies, displayResults };
