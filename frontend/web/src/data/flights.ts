/**
 * Flight page content: airlines, airports, international connections and FAQs.
 * General travel information only. No live schedules, fares or seat availability are shown;
 * the team checks those with the airlines when a traveller enquires.
 * Airline networks change: review this list each season.
 */

export const DOMESTIC_AIRLINES = [
  { name: 'Buddha Air', note: 'Largest domestic network, turboprops between the main cities' },
  { name: 'Yeti Airlines', note: 'Kathmandu, Pokhara and the main Terai cities' },
  { name: 'Shree Airlines', note: 'Domestic city routes' },
  { name: 'Nepal Airlines', note: 'National carrier, domestic and international' },
  { name: 'Tara Air', note: 'Short-runway mountain flights, including Lukla' },
  { name: 'Summit Air', note: 'Lukla and other mountain airstrips' },
  { name: 'Sita Air', note: 'Mountain and remote-area flights' },
];

export const INTERNATIONAL_AIRLINES = [
  'Nepal Airlines', 'Himalaya Airlines', 'Qatar Airways', 'flydubai', 'Air Arabia', 'Turkish Airlines',
  'Air India', 'IndiGo', 'Thai Airways', 'Biman Bangladesh', 'Druk Air', 'China Eastern', 'Jazeera Airways',
];

export const NEPAL_AIRPORTS = [
  { name: 'Tribhuvan International Airport', code: 'KTM', city: 'Kathmandu' },
  { name: 'Gautam Buddha International Airport', code: 'BWA', city: 'Bhairahawa (Lumbini)' },
  { name: 'Pokhara International Airport', code: 'PKR', city: 'Pokhara' },
  { name: 'Tenzing-Hillary Airport', code: 'LUA', city: 'Lukla' },
  { name: 'Ramechhap (Manthali) Airport', code: 'RHP', city: 'Ramechhap' },
  { name: 'Jomsom Airport', code: 'JMO', city: 'Jomsom' },
  { name: 'Bharatpur Airport', code: 'BHR', city: 'Bharatpur (Chitwan)' },
  { name: 'Biratnagar Airport', code: 'BIR', city: 'Biratnagar' },
  { name: 'Nepalgunj Airport', code: 'KEP', city: 'Nepalgunj' },
  { name: 'Janakpur Airport', code: 'JKR', city: 'Janakpur' },
  { name: 'Bhadrapur Airport', code: 'BDP', city: 'Bhadrapur' },
  { name: 'Dhangadhi Airport', code: 'DHI', city: 'Dhangadhi' },
  { name: 'Tumlingtar Airport', code: 'TMI', city: 'Tumlingtar' },
  { name: 'Simara Airport', code: 'SIF', city: 'Simara' },
  { name: 'Simikot Airport', code: 'IMK', city: 'Simikot' },
  { name: 'Jumla Airport', code: 'JUM', city: 'Jumla' },
];

/** International destinations travellers ask us about, with how they usually connect from Kathmandu. */
export const INTERNATIONAL_DESTINATIONS = [
  { city: 'Delhi', how: 'Non-stop from Kathmandu' },
  { city: 'Dubai', how: 'Non-stop from Kathmandu' },
  { city: 'Doha', how: 'Non-stop from Kathmandu' },
  { city: 'Istanbul', how: 'Non-stop from Kathmandu' },
  { city: 'Bangkok', how: 'Non-stop from Kathmandu' },
  { city: 'Kuala Lumpur', how: 'Non-stop from Kathmandu' },
  { city: 'Dhaka', how: 'Non-stop from Kathmandu' },
  { city: 'Paro (Bhutan)', how: 'Non-stop from Kathmandu' },
  { city: 'London', how: 'Usually via Doha, Dubai, Istanbul or Delhi' },
  { city: 'Paris', how: 'Usually via Doha, Dubai or Istanbul' },
  { city: 'New York', how: 'Usually via Doha, Dubai or Istanbul' },
  { city: 'Sydney', how: 'Usually via Bangkok or Kuala Lumpur' },
];

export const FLIGHT_FAQ: { q: string; a: string }[] = [
  { q: 'Which airlines fly domestic routes in Nepal?', a: 'The main city routes are flown by Buddha Air, Yeti Airlines, Shree Airlines and Nepal Airlines. Lukla and other short mountain airstrips are served by smaller aircraft from airlines such as Tara Air, Summit Air and Sita Air. We check every option for your route and dates.' },
  { q: 'How do I book a flight with Mountain Planet Nepal?', a: 'Search your route and dates above and send the request on WhatsApp or by email. Our team checks schedules and fares with the airlines, sends you the options, and books once you confirm. Nothing is booked or charged until you say yes.' },
  { q: 'Why are Lukla flights often delayed or cancelled?', a: 'Lukla is a short mountain runway and flights only operate in good visibility, so cloud or wind can delay or cancel them, sometimes for a day or more. Flights usually leave early in the morning when the weather is clearest. We recommend keeping one or two spare days at the end of an Everest trek.' },
  { q: 'Do Lukla flights leave from Kathmandu or Ramechhap?', a: 'In the busy spring and autumn seasons most Lukla flights depart from Ramechhap (Manthali), about a 4–5 hour drive from Kathmandu, to ease congestion at Kathmandu airport. Outside those months many flights go from Kathmandu. We arrange the road transfer to Ramechhap when needed.' },
  { q: 'What is the baggage allowance on mountain flights?', a: 'Small mountain aircraft have tight limits, typically around 15 kg in total including hand luggage on Lukla flights. Larger aircraft on city routes allow more. Exact limits vary by airline and route, so we confirm them for your booking. Extra baggage, when allowed, is charged per kilo.' },
  { q: 'Do foreign travellers pay a different fare on domestic flights?', a: 'Yes. Nepal’s domestic airlines charge foreign nationals a separate fare, usually quoted in US dollars, which is higher than the fare for Nepali citizens. We always quote the fare that applies to you.' },
  { q: 'What documents do I need to fly within Nepal?', a: 'Foreign travellers need their passport for domestic flights. Nepali citizens need a valid ID such as a citizenship card. Trekking permits are checked separately on the trail, not at the airport.' },
  { q: 'How early should I arrive at the airport?', a: 'We suggest arriving about one hour before a domestic flight and about three hours before an international flight from Kathmandu. Security queues at Tribhuvan International Airport can be long in peak season.' },
  { q: 'Can I change or cancel my flight?', a: 'Changes and refunds depend on the airline’s fare rules, which we share before you book. When a flight is cancelled because of weather, airlines normally move you to the next available flight. We help with changes and rebooking.' },
  { q: 'Can you arrange airport pickup and a hotel with my flight?', a: 'Yes. We can add an airport transfer, a hotel or a full trek or tour to your flight, so everything fits together. Ask in the same request.' },
  { q: 'Do you help with international flights?', a: 'Yes. Tell us where you are flying from and your trip dates, and we help plan arrival and departure flights to Kathmandu that fit your itinerary.' },
  { q: 'Can I get a visa on arrival in Nepal?', a: 'Visitors of many nationalities can get a tourist visa on arrival at Tribhuvan International Airport, but rules differ by nationality and change from time to time. Check the Nepal Department of Immigration website before you travel.' },
  { q: 'Do I need travel insurance?', a: 'We strongly recommend it. If you are trekking, choose cover that includes high-altitude trekking and emergency helicopter evacuation, and check the maximum altitude your policy covers.' },
];
