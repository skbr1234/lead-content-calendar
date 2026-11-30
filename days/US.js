/* Important days: United States. Same format as days/DE.js. */
(function(root){
const US={
  code:"US",name:"United States",en:"United States",language:"English",
  days:[
  // Federal holidays
  {id:"new-years-day",name:"New Year's Day",en:"New Year's Day",cat:"public",when:{fixed:[1,1]},fit:["all"],imp:3,closed:"most",idea:"Fresh start, resolutions"},
  {id:"mlk-day",name:"Martin Luther King Jr. Day",en:"Martin Luther King Jr. Day",cat:"public",when:{nth:[1,1,3]},fit:["all"],imp:2,mood:"somber",idea:"Respectful tone; community, service"},
  {id:"presidents-day",name:"Presidents' Day",en:"Presidents' Day",cat:"public",when:{nth:[2,1,3]},fit:["retail","b2c"],imp:2,idea:"Big sales weekend for retail"},
  {id:"memorial-day",name:"Memorial Day",en:"Memorial Day",cat:"public",when:{nth:[5,1,-1]},fit:["all"],imp:3,closed:"some",idea:"Start of summer, barbecues, sales; respectful about the fallen"},
  {id:"juneteenth",name:"Juneteenth",en:"Juneteenth",cat:"public",when:{fixed:[6,19]},fit:["all"],imp:2,mood:"somber",idea:"Respectful tone; no sales angle"},
  {id:"independence-day",name:"Independence Day",en:"Fourth of July",cat:"public",when:{fixed:[7,4]},fit:["all"],imp:3,lead:2,closed:"most",idea:"Cookouts, fireworks, parties"},
  {id:"labor-day",name:"Labor Day",en:"Labor Day",cat:"public",when:{nth:[9,1,1]},fit:["all"],imp:3,closed:"most",idea:"End of summer, sales weekend"},
  {id:"columbus-day",name:"Indigenous Peoples' Day / Columbus Day",en:"Indigenous Peoples' Day / Columbus Day",cat:"public",when:{nth:[10,1,2]},fit:["b2c"],imp:1,mood:"somber",idea:"Sensitive day; avoid unless it fits"},
  {id:"veterans-day",name:"Veterans Day",en:"Veterans Day",cat:"public",when:{fixed:[11,11]},fit:["all"],imp:2,idea:"Thank veterans; veteran discount if you offer one"},
  {id:"thanksgiving",name:"Thanksgiving",en:"Thanksgiving",cat:"public",when:{nth:[11,4,4]},fit:["all"],imp:3,lead:3,closed:"most",idea:"Gratitude, family meal, pre-orders"},
  {id:"christmas",name:"Christmas Day",en:"Christmas Day",cat:"public",when:{fixed:[12,25]},fit:["all"],imp:3,closed:"most",idea:"Holiday greetings"},
  {id:"mardi-gras",name:"Mardi Gras",en:"Mardi Gras",cat:"cultural",when:{easter:-47},fit:["food","retail"],imp:2,idea:"Parades, king cake (biggest in Louisiana)"},
  // Cultural
  {id:"valentines-day",name:"Valentine's Day",en:"Valentine's Day",cat:"cultural",when:{fixed:[2,14]},fit:["food","retail","clinic","design"],imp:3,lead:3,idea:"Date night, gifts"},
  {id:"st-patricks-day",name:"St. Patrick's Day",en:"St. Patrick's Day",cat:"cultural",when:{fixed:[3,17]},match:"bier|beer|pub|bar\\b|irish|whisk",fit:["food","retail"],imp:2,idea:"Green everything, parties"},
  {id:"easter",name:"Easter",en:"Easter",cat:"religious",when:{easter:0},fit:["b2c"],imp:2,idea:"Easter brunch, egg hunts"},
  {id:"cinco-de-mayo",name:"Cinco de Mayo",en:"Cinco de Mayo",cat:"cultural",when:{fixed:[5,5]},match:"mexi|taco|burrito|tex|cantina|tequila",fit:["food"],imp:2,idea:"Mexican food and drinks (only if authentic to you)"},
  {id:"mothers-day",name:"Mother's Day",en:"Mother's Day",cat:"cultural",when:{nth:[5,0,2]},fit:["food","retail","clinic","design","coach"],imp:3,lead:4,idea:"Gifts, brunch, treat mom"},
  {id:"fathers-day",name:"Father's Day",en:"Father's Day",cat:"cultural",when:{nth:[6,0,3]},fit:["food","retail","b2c"],imp:3,lead:4,idea:"Gifts, grilling, dad jokes"},
  {id:"back-to-school",name:"Back to School",en:"Back to School",cat:"shopping",when:{nth:[8,1,3]},fit:["retail","coach","b2c"],imp:2,approx:true,idea:"School supplies, routines (dates vary by state)"},
  {id:"halloween-us",name:"Halloween",en:"Halloween",cat:"popculture",when:{fixed:[10,31]},fit:["food","retail","b2c"],imp:3,lead:3,idea:"Costumes, candy, spooky specials"},
  {id:"christmas-eve",name:"Christmas Eve",en:"Christmas Eve",cat:"cultural",when:{fixed:[12,24]},fit:["all"],imp:2,lead:2,closed:"some",idea:"Last-minute gifts, holiday hours"},
  {id:"new-years-eve",name:"New Year's Eve",en:"New Year's Eve",cat:"cultural",when:{fixed:[12,31]},fit:["b2c"],imp:3,lead:2,idea:"Parties, last chance of the year"},
  // Shopping and business
  {id:"black-friday-us",name:"Black Friday",en:"Black Friday",cat:"shopping",when:{nth:[11,4,4],off:1},fit:["retail","food","b2c","it"],imp:3,lead:3,idea:"Biggest sales day"},
  {id:"small-business-saturday",name:"Small Business Saturday",en:"Small Business Saturday",cat:"shopping",when:{nth:[11,4,4],off:2},fit:["b2c"],imp:3,lead:2,idea:"Shop local: made for small businesses"},
  {id:"cyber-monday-us",name:"Cyber Monday",en:"Cyber Monday",cat:"shopping",when:{nth:[11,4,4],off:4},fit:["retail","it"],imp:2,idea:"Online deals"},
  {id:"giving-tuesday",name:"Giving Tuesday",en:"Giving Tuesday",cat:"shopping",when:{nth:[11,4,4],off:5},fit:["all"],imp:2,idea:"Give back: donation or community action"},
  {id:"tax-day",name:"Tax Day",en:"Tax Day",cat:"shopping",when:{fixed:[4,15]},fit:["b2b","coach","agency","food"],imp:1,idea:"Deadline relief; for food: tax-day treat"},
  {id:"small-business-week",name:"National Small Business Week",en:"Small Business Week",cat:"shopping",when:{nth:[5,0,1]},fit:["b2b","agency","it"],imp:1,approx:true,idea:"Share your story as a small business"},
  {id:"budget-season-us",name:"Next year's budget planning",en:"Budget planning",cat:"shopping",when:{fixed:[9,15]},fit:["b2b","it","agency"],imp:2,idea:"Companies plan next year's budget"},
  // Pop culture and food days
  {id:"super-bowl-us",name:"Super Bowl Sunday",en:"Super Bowl Sunday",cat:"sports",when:{nth:[2,0,2]},fit:["food","retail"],imp:3,lead:3,idea:"Watch parties, wings, pizza, pre-orders"},
  {id:"national-pizza-day",name:"National Pizza Day",en:"National Pizza Day",cat:"popculture",when:{fixed:[2,9]},match:"pizz|ital",fit:["food"],imp:2,idea:"Pizza special"},
  {id:"pi-day-us",name:"Pi Day",en:"Pi Day",cat:"popculture",when:{fixed:[3,14]},match:"pie\\b|bakery|bäck|it\\b|tech|software|math|tutor",fit:["food","it","coach"],imp:2,idea:"Pie deals at 3.14, or a nerdy hook"},
  {id:"march-madness",name:"March Madness begins",en:"March Madness",cat:"sports",when:{nth:[3,4,3]},fit:["food","retail"],imp:1,approx:true,idea:"Bracket watch parties (check real dates)"},
  {id:"earth-day-us",name:"Earth Day",en:"Earth Day",cat:"awareness",when:{fixed:[4,22]},fit:["b2c"],imp:1,idea:"One real sustainability step"},
  {id:"star-wars-day-us",name:"Star Wars Day",en:"Star Wars Day",cat:"popculture",when:{fixed:[5,4]},fit:["food","retail","it"],imp:1,idea:"May the 4th pun"},
  {id:"national-burger-day",name:"National Burger Day",en:"National Burger Day",cat:"popculture",when:{fixed:[5,28]},match:"burger",fit:["food"],imp:2,idea:"Burger special"},
  {id:"national-donut-day",name:"National Donut Day",en:"National Donut Day",cat:"popculture",when:{nth:[6,5,1]},match:"donut|doughnut|bäck|bakery|coffee|caf[eé]",fit:["food"],imp:1,idea:"Donut deal (bakeries, cafés)"},
  {id:"national-french-fry-day",name:"National French Fry Day",en:"National French Fry Day",cat:"popculture",when:{fixed:[7,13]},match:"pommes|fries|frites|burger|snack|grill|diner",fit:["food"],imp:1,idea:"Fries special"},
  {id:"national-coffee-day",name:"National Coffee Day",en:"National Coffee Day",cat:"popculture",when:{fixed:[9,29]},match:"coffee|caf[eé]|bakery|espresso|donut",fit:["food"],imp:2,idea:"Coffee deal"},
  {id:"world-health-day-us",name:"World Health Day",en:"World Health Day",cat:"awareness",when:{fixed:[4,7]},fit:["clinic","coach"],imp:2,idea:"Health tips"},
  {id:"cybersecurity-month-us",name:"Cybersecurity Awareness Month",en:"Cybersecurity Awareness Month",cat:"awareness",when:{fixed:[10,1]},fit:["it"],imp:2,idea:"A month of security tips"},
  // Religious days with lunar calendars (dates listed per year, may shift by a day)
  {id:"ramadan-start-us",name:"Ramadan begins",en:"Start of Ramadan",cat:"religious",when:{dates:{"2026":"02-18","2027":"02-08","2028":"01-28","2029":"01-16"}},fit:["food","retail"],imp:1,approx:true,idea:"Respectful greeting"},
  {id:"eid-al-fitr-us",name:"Eid al-Fitr",en:"Eid al-Fitr",cat:"religious",when:{dates:{"2026":"03-20","2027":"03-10","2028":"02-27","2029":"02-15"}},fit:["food","retail"],imp:1,approx:true,idea:"Respectful greeting"},
  {id:"hanukkah",name:"Hanukkah begins",en:"Hanukkah",cat:"religious",when:{dates:{"2026":"12-04","2027":"12-24","2028":"12-12","2029":"12-01"}},fit:["food","retail"],imp:1,approx:true,idea:"Respectful greeting (evening start)"},
  {id:"lunar-new-year-us",name:"Lunar New Year",en:"Lunar New Year",cat:"cultural",when:{dates:{"2026":"02-17","2027":"02-06","2028":"01-26","2029":"02-13"}},match:"chin|asia|wok|sushi|vietnam|thai|korea|dim sum|ramen",fit:["food","retail"],imp:1,idea:"Only if it fits your business or customers"}
  ]
};
if(typeof module==="object"&&module.exports)module.exports=US;else{(root.PlannerDays=root.PlannerDays||{}).US=US}
})(typeof self!=="undefined"?self:this);
