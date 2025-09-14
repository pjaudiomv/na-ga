#!/bin/bash

# Georgia Region Counties with Service Body Names
# This command gets all counties (location_sub_province) for Georgia Region (service body 57) 
# with their corresponding service body IDs, names, and meeting counts

{
  curl -s "https://bmlt.sezf.org/main_server/client_interface/json/?switcher=GetSearchResults&services=57&recursive=1&data_field_key=location_sub_province,service_body_bigint" > /tmp/meetings.json
  curl -s "https://bmlt.sezf.org/main_server/client_interface/json/?switcher=GetServiceBodies" > /tmp/service_bodies.json
  
  jq -r -s '
    # Load service bodies into a lookup table
    (.[1] | map({(.id): .name}) | add) as $sb_names |
    
    # Process meetings data  
    .[0] | 
    group_by(.location_sub_province, .service_body_bigint) |
    map({
      county: (if .[0].location_sub_province == "" then "(Empty County)" else .[0].location_sub_province end),
      service_body_id: .[0].service_body_bigint,
      service_body_name: $sb_names[.[0].service_body_bigint],
      meeting_count: length
    }) |
    sort_by(.county, .service_body_name) |
    
    # Print header
    "County,Service Body ID,Service Body Name,Meeting Count",
    
    # Print data
    (.[] | "\(.county),\(.service_body_id),\(.service_body_name),\(.meeting_count)")
  ' /tmp/meetings.json /tmp/service_bodies.json | column -t -s','
  
  # Clean up temp files
  rm -f /tmp/meetings.json /tmp/service_bodies.json
}
