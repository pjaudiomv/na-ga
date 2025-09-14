/**
 * Georgia Counties Map Data Generator
 * 
 * This script fetches detailed meeting data including coordinates for map visualization
 * and organizes it by counties with area (service body) information for color coding.
 */

import { BmltClient } from 'bmlt-query-client';
import { writeFileSync } from 'fs';

const client = new BmltClient({
  rootServerURL: 'https://bmlt.sezf.org/main_server'
});

// Color palette for different areas (service bodies)
const AREA_COLORS = [
  '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7',
  '#DDA0DD', '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E9',
  '#F8C471', '#82E0AA', '#F1948A', '#85C1E9', '#D7BDE2'
];

async function getDetailedGeorgiaData() {
  try {
    console.log('🔍 Fetching detailed Georgia Region data for mapping...\n');

    // Get all service bodies to create a comprehensive lookup
    const serviceBodies = await client.getServiceBodies();
    const serviceBodyLookup = {};
    const areaHierarchy = {};
    
    serviceBodies.forEach(sb => {
      serviceBodyLookup[sb.id] = {
        id: sb.id,
        name: sb.name,
        type: sb.sb_type,
        parentId: sb.parent_id,
        description: sb.description || '',
        url: sb.uri || '',
        email: sb.sb_email || '',
        meetingEmail: sb.sb_meeting_email || ''
      };
      
      // Build hierarchy for area relationships
      if (sb.parent_id && sb.parent_id !== '0') {
        if (!areaHierarchy[sb.parent_id]) {
          areaHierarchy[sb.parent_id] = [];
        }
        areaHierarchy[sb.parent_id].push(sb.id);
      }
    });

    console.log(`📋 Found ${serviceBodies.length} service bodies`);

    // Get all meetings with comprehensive data including coordinates
    const meetings = await client.searchMeetings({
      services: [57], // Georgia Region
      recursive: true,
      data_field_key: [
        'id_bigint', 'service_body_bigint', 'meeting_name', 
        'location_sub_province', 'location_province', 'location_municipality',
        'location_street', 'location_postal_code_1',
        'latitude', 'longitude', 'start_time', 'duration_time',
        'weekday_tinyint', 'formats', 'comments'
      ].join(',')
    });

    console.log(`🎯 Found ${meetings.length} meetings in Georgia Region\n`);

    // Process meetings and group by county with detailed information
    const countyData = new Map();
    const meetingsByArea = new Map();

    meetings.forEach(meeting => {
      const county = meeting.location_sub_province || '(Unspecified County)';
      const serviceBodyId = meeting.service_body_bigint;
      const serviceBodyInfo = serviceBodyLookup[serviceBodyId];
      
      // Track meetings by area for color assignment
      if (!meetingsByArea.has(serviceBodyId)) {
        meetingsByArea.set(serviceBodyId, []);
      }
      meetingsByArea.get(serviceBodyId).push(meeting);

      // Group by county
      if (!countyData.has(county)) {
        countyData.set(county, {
          county: county,
          meetings: [],
          areas: new Map(),
          totalMeetings: 0,
          coordinates: []
        });
      }

      const countyInfo = countyData.get(county);
      countyInfo.meetings.push({
        id: meeting.id_bigint,
        name: meeting.meeting_name,
        serviceBodyId: serviceBodyId,
        serviceBodyName: serviceBodyInfo ? serviceBodyInfo.name : 'Unknown',
        latitude: parseFloat(meeting.latitude) || null,
        longitude: parseFloat(meeting.longitude) || null,
        address: [
          meeting.location_street,
          meeting.location_municipality,
          meeting.location_postal_code_1
        ].filter(Boolean).join(', '),
        startTime: meeting.start_time,
        weekday: meeting.weekday_tinyint,
        duration: meeting.duration_time,
        formats: meeting.formats,
        comments: meeting.comments
      });

      // Track area participation in county
      if (!countyInfo.areas.has(serviceBodyId)) {
        countyInfo.areas.set(serviceBodyId, {
          serviceBodyInfo: serviceBodyInfo,
          count: 0
        });
      }
      countyInfo.areas.get(serviceBodyId).count++;
      countyInfo.totalMeetings++;

      // Collect valid coordinates for county center calculation
      if (meeting.latitude && meeting.longitude) {
        countyInfo.coordinates.push({
          lat: parseFloat(meeting.latitude),
          lng: parseFloat(meeting.longitude)
        });
      }
    });

    // Process county data and assign colors
    const processedCounties = [];
    let colorIndex = 0;

    countyData.forEach((data, county) => {
      // Find dominant area (most meetings in county)
      let dominantArea = null;
      let maxMeetings = 0;
      
      data.areas.forEach((areaData, areaId) => {
        if (areaData.count > maxMeetings) {
          maxMeetings = areaData.count;
          dominantArea = {
            id: areaId,
            name: areaData.serviceBodyInfo ? areaData.serviceBodyInfo.name : 'Unknown',
            info: areaData.serviceBodyInfo,
            meetings: areaData.count
          };
        }
      });

      // Calculate county center from meeting coordinates
      let centerLat = null;
      let centerLng = null;
      if (data.coordinates.length > 0) {
        centerLat = data.coordinates.reduce((sum, coord) => sum + coord.lat, 0) / data.coordinates.length;
        centerLng = data.coordinates.reduce((sum, coord) => sum + coord.lng, 0) / data.coordinates.length;
      }

      // Assign color (consistent for same area)
      let areaColor = '#CCCCCC'; // Default gray
      if (dominantArea) {
        const areaColorIndex = Array.from(meetingsByArea.keys()).indexOf(dominantArea.id);
        areaColor = AREA_COLORS[areaColorIndex % AREA_COLORS.length];
      }

      processedCounties.push({
        county: county,
        totalMeetings: data.totalMeetings,
        dominantArea: dominantArea,
        allAreas: Array.from(data.areas.entries()).map(([areaId, areaData]) => ({
          id: areaId,
          name: areaData.serviceBodyInfo ? areaData.serviceBodyInfo.name : 'Unknown',
          meetings: areaData.count,
          info: areaData.serviceBodyInfo
        })),
        meetings: data.meetings,
        centerCoordinates: centerLat && centerLng ? { lat: centerLat, lng: centerLng } : null,
        color: areaColor,
        validCoordinates: data.coordinates.length
      });
    });

    // Sort by county name
    processedCounties.sort((a, b) => a.county.localeCompare(b.county));

    // Create area summary for legend
    const areaSummary = [];
    meetingsByArea.forEach((meetings, areaId) => {
      const areaInfo = serviceBodyLookup[areaId];
      const areaColorIndex = Array.from(meetingsByArea.keys()).indexOf(areaId);
      areaSummary.push({
        id: areaId,
        name: areaInfo ? areaInfo.name : 'Unknown',
        info: areaInfo,
        color: AREA_COLORS[areaColorIndex % AREA_COLORS.length],
        meetingCount: meetings.length,
        counties: processedCounties.filter(county => 
          county.allAreas.some(area => area.id === areaId)
        ).length
      });
    });

    // Sort areas by meeting count
    areaSummary.sort((a, b) => b.meetingCount - a.meetingCount);

    return {
      counties: processedCounties,
      areas: areaSummary,
      totals: {
        totalCounties: processedCounties.length,
        totalMeetings: processedCounties.reduce((sum, county) => sum + county.totalMeetings, 0),
        totalAreas: areaSummary.length,
        countiesWithCoordinates: processedCounties.filter(c => c.centerCoordinates).length
      }
    };

  } catch (error) {
    console.error('❌ Error fetching detailed data:', error);
    throw error;
  }
}

function displayMapDataSummary(mapData) {
  console.log('🗺️  Georgia Counties Map Data Summary:\n');

  console.log(`📊 Overview:`);
  console.log(`   Total Counties: ${mapData.totals.totalCounties}`);
  console.log(`   Total Meetings: ${mapData.totals.totalMeetings}`);
  console.log(`   Total Areas: ${mapData.totals.totalAreas}`);
  console.log(`   Counties with Coordinates: ${mapData.totals.countiesWithCoordinates}`);

  console.log(`\n🎨 Areas by Meeting Count:`);
  mapData.areas.slice(0, 10).forEach((area, index) => {
    console.log(`   ${index + 1}. ${area.name}: ${area.meetingCount} meetings (${area.counties} counties)`);
  });

  console.log(`\n🏞️  Top Counties by Meeting Count:`);
  mapData.counties
    .sort((a, b) => b.totalMeetings - a.totalMeetings)
    .slice(0, 10)
    .forEach((county, index) => {
      console.log(`   ${index + 1}. ${county.county}: ${county.totalMeetings} meetings (${county.dominantArea ? county.dominantArea.name : 'No Area'})`);
    });
}

async function main() {
  try {
    console.log('🚀 Georgia Counties Map Data Generator\n');
    console.log('Fetching comprehensive meeting data for map visualization...\n');

    const mapData = await getDetailedGeorgiaData();
    
    displayMapDataSummary(mapData);

    // Save data as JSON for web map
    const outputFile = 'georgia-map-data.json';
    writeFileSync(outputFile, JSON.stringify(mapData, null, 2));
    console.log(`\n💾 Map data saved to: ${outputFile}`);

    // Also save a simplified version for quick loading
    const simplifiedData = {
      counties: mapData.counties.map(county => ({
        county: county.county,
        totalMeetings: county.totalMeetings,
        dominantArea: county.dominantArea ? {
          name: county.dominantArea.name,
          meetings: county.dominantArea.meetings
        } : null,
        centerCoordinates: county.centerCoordinates,
        color: county.color
      })),
      areas: mapData.areas.map(area => ({
        name: area.name,
        color: area.color,
        meetingCount: area.meetingCount,
        counties: area.counties
      })),
      totals: mapData.totals
    };

    const simplifiedFile = 'georgia-map-data-simple.json';
    writeFileSync(simplifiedFile, JSON.stringify(simplifiedData, null, 2));
    console.log(`📄 Simplified map data saved to: ${simplifiedFile}`);

  } catch (error) {
    console.error('💥 Failed to generate map data:', error);
    process.exit(1);
  }
}

// Run the main function
if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(console.error);
}

export { getDetailedGeorgiaData, displayMapDataSummary };