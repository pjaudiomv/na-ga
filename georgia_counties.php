<?php
/**
 * Georgia Counties with Service Bodies - PHP Version
 * 
 * This script retrieves all counties (location_sub_province) for the Georgia Region
 * (service body 57) with their corresponding service body information using PHP.
 */

// Configuration
const BASE_URL = 'https://bmlt.sezf.org/main_server/client_interface/json/';
const GEORGIA_REGION_ID = 57;

/**
 * Make HTTP request to BMLT API
 */
function bmltApiRequest($endpoint, $params = []) {
    $url = BASE_URL . '?' . http_build_query(array_merge(['switcher' => $endpoint], $params));
    
    $context = stream_context_create([
        'http' => [
            'method' => 'GET',
            'header' => "User-Agent: GeorgiaCountiesScript/1.0\r\n",
            'timeout' => 30
        ]
    ]);
    
    $response = file_get_contents($url, false, $context);
    
    if ($response === FALSE) {
        throw new Exception("Failed to fetch data from: $url");
    }
    
    $data = json_decode($response, true);
    
    if (json_last_error() !== JSON_ERROR_NONE) {
        throw new Exception("Invalid JSON response: " . json_last_error_msg());
    }
    
    return $data;
}

/**
 * Get all service bodies and create lookup array
 */
function getServiceBodies() {
    echo "📋 Fetching service bodies...\n";
    $serviceBodies = bmltApiRequest('GetServiceBodies');
    
    $lookup = [];
    foreach ($serviceBodies as $sb) {
        $lookup[$sb['id']] = $sb['name'];
    }
    
    echo "   Found " . count($serviceBodies) . " service bodies\n";
    return $lookup;
}

/**
 * Get Georgia Region meetings
 */
function getGeorgiaMeetings() {
    echo "🎯 Fetching Georgia Region meetings...\n";
    
    $meetings = bmltApiRequest('GetSearchResults', [
        'services' => GEORGIA_REGION_ID,
        'recursive' => 1,
        'data_field_key' => 'location_sub_province,service_body_bigint'
    ]);
    
    echo "   Found " . count($meetings) . " meetings in Georgia Region\n\n";
    return $meetings;
}

/**
 * Process and group meetings by county and service body
 */
function processCountyData($meetings, $serviceBodyLookup) {
    $countyServiceBodyMap = [];
    
    foreach ($meetings as $meeting) {
        $county = empty($meeting['location_sub_province']) ? '(Empty County)' : $meeting['location_sub_province'];
        $serviceBodyId = $meeting['service_body_bigint'];
        $key = "$county|$serviceBodyId";
        
        if (isset($countyServiceBodyMap[$key])) {
            $countyServiceBodyMap[$key]['count']++;
        } else {
            $countyServiceBodyMap[$key] = [
                'county' => $county,
                'service_body_id' => $serviceBodyId,
                'service_body_name' => $serviceBodyLookup[$serviceBodyId] ?? 'Unknown',
                'count' => 1
            ];
        }
    }
    
    // Convert to indexed array and sort
    $results = array_values($countyServiceBodyMap);
    
    // Sort by county first, then by service body name
    usort($results, function($a, $b) {
        if ($a['county'] !== $b['county']) {
            return strcmp($a['county'], $b['county']);
        }
        return strcmp($a['service_body_name'], $b['service_body_name']);
    });
    
    return $results;
}

/**
 * Display results in formatted table
 */
function displayResults($results) {
    echo "📊 Georgia Counties with Service Bodies:\n\n";
    
    // Calculate column widths
    $maxCountyWidth = max(20, max(array_map(fn($r) => strlen($r['county']), $results)));
    $maxServiceNameWidth = max(35, max(array_map(fn($r) => strlen($r['service_body_name']), $results)));
    
    // Print header
    $header = sprintf(
        "%-{$maxCountyWidth}s | %-3s | %-{$maxServiceNameWidth}s | %s",
        'County', 'ID', 'Service Body Name', 'Count'
    );
    echo $header . "\n";
    echo str_repeat('-', strlen($header)) . "\n";
    
    // Print data
    foreach ($results as $result) {
        printf(
            "%-{$maxCountyWidth}s | %-3s | %-{$maxServiceNameWidth}s | %d\n",
            $result['county'],
            $result['service_body_id'],
            $result['service_body_name'],
            $result['count']
        );
    }
    
    // Print summary
    $totalCombinations = count($results);
    $uniqueCounties = count(array_unique(array_column($results, 'county')));
    $uniqueServiceBodies = count(array_unique(array_column($results, 'service_body_id')));
    $totalMeetings = array_sum(array_column($results, 'count'));
    
    echo "\n📈 Summary:\n";
    echo "   Total unique county-service body combinations: $totalCombinations\n";
    echo "   Total unique counties: $uniqueCounties\n";
    echo "   Total unique service bodies: $uniqueServiceBodies\n";
    echo "   Total meetings: $totalMeetings\n";
}

/**
 * Generate CSV output
 */
function generateCSV($results) {
    $csvData = "County,Service Body ID,Service Body Name,Meeting Count\n";
    
    foreach ($results as $result) {
        $csvData .= sprintf(
            '"%s","%s","%s","%d"' . "\n",
            str_replace('"', '""', $result['county']),
            $result['service_body_id'],
            str_replace('"', '""', $result['service_body_name']),
            $result['count']
        );
    }
    
    return $csvData;
}

/**
 * Show top counties by meeting count
 */
function showTopCounties($results) {
    echo "\n🏆 Top 10 Counties by Meeting Count:\n";
    
    // Aggregate by county
    $countyTotals = [];
    foreach ($results as $result) {
        $county = $result['county'];
        if (isset($countyTotals[$county])) {
            $countyTotals[$county] += $result['count'];
        } else {
            $countyTotals[$county] = $result['count'];
        }
    }
    
    // Sort and take top 10
    arsort($countyTotals);
    $topCounties = array_slice($countyTotals, 0, 10, true);
    
    $rank = 1;
    foreach ($topCounties as $county => $count) {
        echo "   $rank. $county: $count meetings\n";
        $rank++;
    }
}

/**
 * Main execution function
 */
function main() {
    try {
        echo "🚀 Georgia Counties with Service Bodies Report (PHP Version)\n\n";
        echo "Using BMLT API: " . BASE_URL . "\n\n";
        
        // Get service bodies lookup
        $serviceBodyLookup = getServiceBodies();
        
        // Get Georgia meetings
        $meetings = getGeorgiaMeetings();
        
        // Process data
        $results = processCountyData($meetings, $serviceBodyLookup);
        
        // Display results
        displayResults($results);
        
        // Show top counties
        showTopCounties($results);
        
        // Generate and save CSV
        $csv = generateCSV($results);
        $csvFile = 'georgia_counties_service_bodies_php.csv';
        file_put_contents($csvFile, $csv);
        echo "\n📄 CSV saved to: $csvFile\n";
        
    } catch (Exception $e) {
        echo "❌ Error: " . $e->getMessage() . "\n";
        exit(1);
    }
}

// Run the script
if (php_sapi_name() === 'cli') {
    main();
} else {
    // If running in web server, output as HTML
    header('Content-Type: text/html; charset=utf-8');
    echo "<pre>";
    main();
    echo "</pre>";
}
?>