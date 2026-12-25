# Hong Kong from the harbour

Where Hong Kong's data comes from, how it was checked, and the photographs it was compared with. The picture itself is in
[rendering-research.md](rendering-research.md) and its light in [lighting.md](lighting.md). Work done on 25 December 2026, following [the brief](goal.md).

The photographs are Wikimedia Commons thumbnails in `review/hong-kong/ref/`, which Git ignores. No photograph is imported by the site, and the
[local gallery](../../review/hong-kong/index.html) that shows them is never published.

## Data

| What | From | Date | Licence |
| --- | --- | --- | --- |
| Outlines and levels of buildings | [Building layer](https://portal.csdi.gov.hk), Lands Department, through the CSDI Portal | fetched 25 December 2026, newest record 15 December 2026 | The CSDI Portal's terms |
| Relief | [5 m Digital Terrain Model](https://data.gov.hk/en-data/dataset/hk-landsd-openmap-5m-grid-dtm), Lands Department | 2019, stated accuracy ±5 m | The terms of DATA.GOV.HK and of the CSDI Portal |
| Roads, water, piers, bridges, parks, and footprints outside the model | OpenStreetMap, through Overture Maps release 2026-12-16.0 | 16 December 2026 | ODbL |

Hong Kong is the only city here built from Overture's December release. The October release that the other cities used has been deleted from Overture's bucket.

**The snapshot.** The layer is live and changes every week, so `scripts/models/hong-kong-buildings.xz` keeps the 125,381 records that were
fetched, packed, with their count, date and hashes in the `.json` beside it. Everything is built from that file. 20,563 of the records have no height
or no outline.

**Levels.** Both Lands Department datasets are in metres above the Hong Kong Principal Datum. Mean sea level is about 1.3 m above that datum (Hong
Kong Aeronautical Information Publication, GEN 2.1; the Observatory gives 1.23 m for an older period), so 1.3 m is taken off every level and the sea is at zero.

**The terrain model is not bare earth.** Woods stand in it at the height of their leaves, and flyovers and open basements are in it too. The build
takes flyovers and basements out near the model, holds the harbour level at OpenStreetMap's shoreline, and resamples the rest on knots 25 m apart in
the model and up to 500 m apart at its edge. Trees on the hills are drawn as a low canopy, because their height is already in the ground.

### Where the heights came from

| In the model | Solids |
| --- | ---: |
| Lands Department, base and top | 10,741 |
| Storeys × 3.2 m | 1 |
| Median | 0 |
| Made by hand: 697 pieces in place of these mapped solids | 23 |
| Left out: canopies and temporary or open-sided structures with no level | 610 |

Of the mapped solids 1,881 stand on a podium and 8,861 on the ground. Three podiums lie wholly inside the tower drawn over them and are not drawn. 542 low
roofs that the smoothed ground would have buried were raised to a storey above it.

| In the surroundings (82,133 footprints, 8,980 of them inside the model and not drawn twice) | Buildings |
| --- | ---: |
| Lands Department | 37,650 |
| Overture's height or floors | 9,863 |
| Median of the 1 km cell | 29,009 |
| Median of the whole box, 14.3 m | 5,611 |

### Checked against other sources

**Landmarks.** The middle of each mapped outline against the coordinates in Wikipedia, which are mostly rounded to a second of arc (about 30 m), and
the layer's top, above the sea, against the heights Wikipedia cites, above the street (which stands 2 to 7 m over the sea here; Hopewell Centre's ground
slopes up to 40 m).

| | East, north of the centre, m | Apart, m | Layer's top, m | Published height, m |
| --- | --- | ---: | ---: | --- |
| Two IFC | −641, −299 | 3 | 406.9 | 412, roof 407 |
| Central Plaza | 832, −872 | 13 | 379.4 | 374 with its mast, roof 309 |
| Bank of China Tower | −405, −965 | 22 | 309.0 | 315, masts 367 |
| The Center | −1,110, −374 | 32 | 298.3 | 292, mast 346 |
| Cheung Kong Center | −511, −935 | 29 | 287.4 | 283 |
| Hopewell Centre | 627, −1,473 | 17 | 218.9 | 222 |
| One IFC | −881, −319 | | 202.4 | 210 |
| Lippo Centre, the taller | −187, −972 | 31 | 186.0 | 186 |
| Jardine House | −653, −552 | 28 | 180.7 | 178.5 |
| HSBC | −613, −852 | | 179.6 | 178.8 |
| AIA Central | −378, −740 | 7 | 172.3 | 185 |
| Central Government Offices | −14, −812 | 28 | 125.1 | |
| Convention and Exhibition Centre | 780, −549 | 73 | 69.0 | |

The Convention Centre's coordinate lies inside its outline, which is 186 by 331 m.

**The ridge.** The skyline seen from the lens at five bearings, in degrees above the level:

| Bearing | Shipped relief | The 5 m survey itself | Copernicus GLO-90 |
| ---: | ---: | ---: | ---: |
| 165° | 0.91 | 1.05 | 1.01 |
| 177° | 0.05 | 0.23 | 0.39 |
| 189° | 1.00 | 1.03 | 1.67 |
| 201° | 2.66 | 2.71 | 2.61 |
| 213° | 2.18 | 2.31 | 2.29 |

The relief is at most 0.18° under the survey, about ten metres at that distance, because the grid smooths the crest. GLO-90 is a separate source, read
through Open-Meteo's elevation service. It includes roofs and trees, and at 189° it runs over the houses on the Peak's shoulder.

Summits, in metres above the sea, relief and then published height: Victoria Peak 546 and 552, High West 482 and 494, Mount Kellett 496 and 501, Mount Gough
466 and 479, Mount Cameron 432 and 439, Jardine's Lookout 425 and 433, Mount Nicholson 419 and 430. Published heights count from the Principal Datum, 1.3 m lower. The
outline was also compared by eye with the panoramas `hong-kong-island-panorama.jpg` and `hong-kong-island-panorama-1.jpg`.

### What the data does not say

- **Central Yards,** the large site between the IFC and the wheel, is under construction. Its developer expects the first phase to open in 2027. The snapshot
  has no building there, so the model shows open ground. What stands on the site today is not known.
- **Uses, tiles, tints and ages** of ordinary buildings are guesses from their height, floors, size and name.
- **Which tower switches its lights off when** is not published. See [the light](lighting.md#late-at-night).
- **The vessels** follow plausible routes and times that are invented. They are tested to stay on the water and apart.

## The landmarks

Drawn by hand in `scripts/models/hong-kong-landmarks.mjs`, on the mapped outlines and levels and from the photographs below. Proportions finer than the outline, such as the depth of
HSBC's trusses or the number of the IFC's fins, are read off photographs and are approximate.

- **Bank of China Tower:** four triangular shafts that end at different heights, bracing in 52 m modules, two masts.
- **Two IFC and One IFC:** shafts that step in, and a crown of vertical fins.
- **HSBC:** three slabs of different heights, eight ladder masts, five levels of hangers, the round deck on top, the ground floor open.
- **Convention and Exhibition Centre:** layered shell roofs over a glass prow, and the older halls behind.
- **Central Plaza, The Center, Jardine House** with its round windows, **the government offices** with their open door, **the Legislative Council, Lippo Centre, Hopewell
  Centre, The Henderson,** the building beside Tamar with a narrowing foot, **the Observation Wheel, the Central piers and the Star Ferry piers.**
- Cheung Kong Center, Exchange Square, AIA Central, the gold Far East Finance Centre and one granite tower keep their mapped solids and take a surface of their own.

## Photographs

All from Wikimedia Commons, seen on 25 December 2026. The licence is the one on the file's page.

### The view across the harbour

| File | Photograph | Author | Licence | What it informs |
| --- | --- | --- | --- | --- |
| `hong-kong-part-1-hongkong8675.jpg` | [Hong Kong, Part 1 - HongKong8675](https://commons.wikimedia.org/wiki/File:Hong_Kong,_Part_1_-_HongKong8675.jpg) | lumoplank | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) | Night, December 2024. What is lit and how: the IFC’s crown, Jardine House floodlit white, colour on a few towers only, lamps on the hill, red and blue in the water |
| `hong-kong-part-3-hongkong8643.jpg` | [Hong Kong, Part 3 - HongKong8643](https://commons.wikimedia.org/wiki/File:Hong_Kong,_Part_3_-_HongKong8643.jpg) | lumoplank | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) | Just after sunset: windows and shops already lit under a red sky, the ridge a dark mass |
| `2019-08-07-a-star-ferry-on-victoria-harbour-at-night-1.jpg` | [2019-08-07 A Star Ferry on Victoria Harbour at night (1)](https://commons.wikimedia.org/wiki/File:2019-08-07_A_Star_Ferry_on_Victoria_Harbour_at_night_%281%29.jpg) | SCP-2000 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | A Star Ferry at dusk; red and blue broken columns on choppy water |
| `hong-kong-part-12-hongkong8487.jpg` | [Hong Kong, Part 12 - HongKong8487](https://commons.wikimedia.org/wiki/File:Hong_Kong,_Part_12_-_HongKong8487.jpg) | lumoplank | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) | The Convention Centre lit gold from inside, Central Plaza’s bars behind it |
| `central-skyline-with-ifc-building-from-star-ferry-in-victori.jpg` | [Central Skyline with IFC building from Star Ferry in Victoria Harbour, Hong Kong 2](https://commons.wikimedia.org/wiki/File:Central_Skyline_with_IFC_building_from_Star_Ferry_in_Victoria_Harbour,_Hong_Kong_2.jpg) | Daniel Case | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) | Clear summer sun on Central, green water |
| `island-hong-kong-20130807-dsc04174.jpg` | [Island, Hong Kong (20130807-DSC04174)](https://commons.wikimedia.org/wiki/File:Island,_Hong_Kong_%2820130807-DSC04174%29.jpg) | Matti Blume | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.en) | Broken cloud, dull olive water, the ridge as one dark line behind pale towers |
| `skyline-of-hong-kong-viewed-from-harbour-s-edge-in-tsim-sha-.jpg` | [Skyline of Hong Kong, viewed from harbour’s edge in Tsim Sha Tsui; 2014](https://commons.wikimedia.org/wiki/File:Skyline_of_Hong_Kong,_viewed_from_harbour%E2%80%99s_edge_in_Tsim_Sha_Tsui;_2014.jpg) | Bernard Spragg. NZ from Christchurch, New Zealand | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) | Winter afternoon: sunlit west faces against navy glass, dark blue water |
| `avenue-of-stars-overview-201508.jpg` | [Avenue of Stars Overview 201508](https://commons.wikimedia.org/wiki/File:Avenue_of_Stars_Overview_201508.jpg) | Wing1990hk | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0) | Clear day from the promenade; the ridge’s outline over Wan Chai |
| `hong-kong-island-panorama-1.jpg` | [Hong Kong Island Panorama (1)](https://commons.wikimedia.org/wiki/File:Hong_Kong_Island_Panorama_%281%29.jpg) | Prosperity Horizons | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | The whole ridge from Wan Chai to Sheung Wan |
| `hong-kong-island-panorama.jpg` | [Hong Kong Island Panorama](https://commons.wikimedia.org/wiki/File:Hong_Kong_Island_Panorama.jpg) | Prosperity Horizons | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | The same, clearer, for the ridge line |
| `hong-kong-island-wide-angle-panorama.jpg` | [Hong Kong Island (wide-angle panorama)](https://commons.wikimedia.org/wiki/File:Hong_Kong_Island_%28wide-angle_panorama%29.jpg) | Exploringlife | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | The same, wider |
| `hongkong-island-skyline.jpg` | [Hongkong Island Skyline](https://commons.wikimedia.org/wiki/File:Hongkong_Island_Skyline.jpg) | JFK007 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | The same, from the west |
| `hkcec-north-side.jpg` | [HKCEC North Side](https://commons.wikimedia.org/wiki/File:HKCEC_North_Side.jpg) | Ceeseven | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | Convention Centre and Central Plaza with the sun ahead; pale haze |
| `hong-kong-island-9664562109.jpg` | [Hong Kong Island (9664562109)](https://commons.wikimedia.org/wiki/File:Hong_Kong_Island_%289664562109%29.jpg) | Filip Maljković from Pancevo, Serbia | [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0) | Low sun on Wan Chai: gold on glass, blue shade |
| `vista-del-puerto-de-victoria-desde-kowloon-hong-kong-2013-08.jpg` | [Vista del Puerto de Victoria desde Kowloon, Hong Kong, 2013-08-11, DD 04](https://commons.wikimedia.org/wiki/File:Vista_del_Puerto_de_Victoria_desde_Kowloon,_Hong_Kong,_2013-08-11,_DD_04.JPG) | Diego Delso | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) | Early evening under thin cloud: hills blue-grey, water grey |
| `evening-over-hong-kong-38911980385.jpg` | [Evening over Hong Kong. (38911980385)](https://commons.wikimedia.org/wiki/File:Evening_over_Hong_Kong._%2838911980385%29.jpg) | Bernard Spragg. NZ from Christchurch, New Zealand | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) | The sun low behind Central: towers in silhouette, layers of haze |
| `evening-hong-kong-18915742936.jpg` | [Evening Hong Kong. (18915742936)](https://commons.wikimedia.org/wiki/File:Evening_Hong_Kong._%2818915742936%29.jpg) | Bernard Spragg. NZ from Christchurch, New Zealand | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) | The same, darker: glitter on the water, derrick lighters |
| `hk-harbour-at-dusk-20110805.jpg` | [HK Harbour at Dusk 20110805](https://commons.wikimedia.org/wiki/File:HK_Harbour_at_Dusk_20110805.jpg) | momo from Hong Kong | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0) | The harbour’s last light, columns of coloured light on the water |
| `central-admiralty-from-victoria-harbour-january-2017.jpg` | [Central & Admiralty from Victoria Harbour, January 2017](https://commons.wikimedia.org/wiki/File:Central_%26_Admiralty_from_Victoria_Harbour,_January_2017.jpg) | Lanáltiran Enguerrade | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | Haze against the sun: skyline in two greys |
| `central-skyline-viewed-from-ocean-terminal-deck.jpg` | [Central Skyline viewed from Ocean Terminal Deck](https://commons.wikimedia.org/wiki/File:Central_Skyline_viewed_from_Ocean_Terminal_Deck.jpg) | Ceeseven | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | Haze: the ridge fades, the IFC does not |
| `2024-12-27-avenue-of-stars-and-skyline-of-wan-chai-hong-kong.jpg` | [2024-12-27 Avenue of Stars and skyline of Wan Chai, Hong Kong](https://commons.wikimedia.org/wiki/File:2024-12-27_Avenue_of_Stars_and_skyline_of_Wan_Chai,_Hong_Kong.jpg) | Alexkom000 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0) | Winter haze over Wan Chai |
| `dsc-230715889.jpg` | [Dsc (230715889)](https://commons.wikimedia.org/wiki/File:Dsc_%28230715889%29.jpeg) | Jorge Cortell | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0) | The IFC in thick haze |
| `hkvictoriaharbour29122005.jpg` | [HKVictoriaHarbour29122005](https://commons.wikimedia.org/wiki/File:HKVictoriaHarbour29122005.JPG) | Simon Shek (assumed by the file page) | Public domain | The IFC against a bright winter cloud |

### Haze, cloud and rain

| File | Photograph | Author | Licence | What it informs |
| --- | --- | --- | --- | --- |
| `hong-kong-skyline-behind-low-flying-clouds-after-leaving-wes.jpg` | [Hong Kong skyline behind low-flying clouds, after leaving West Kowloon Station, July 2026](https://commons.wikimedia.org/wiki/File:Hong_Kong_skyline_behind_low-flying_clouds,_after_leaving_West_Kowloon_Station,_July_2026.jpg) | IrisChronomia | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0) | Low cloud from the harbour front: the IFC half inside it |
| `victoria-harbour-hong-kong-at-night-3360086503.jpg` | [Victoria Harbour, Hong Kong at night (3360086503)](https://commons.wikimedia.org/wiki/File:Victoria_Harbour,_Hong_Kong_at_night_%283360086503%29.jpg) | Andy Mitchell from Glasgow, UK | [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0) | Dusk under a grey deck, the hills fading; blue-grey throughout |
| `panoramio-1.jpg` | [中環 - panoramio (1)](https://commons.wikimedia.org/wiki/File:%E4%B8%AD%E7%92%B0_-_panoramio_%281%29.jpg) | ken93110 | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) | Rain cloud on the hill behind Central’s towers; wet grey glass |
| `hkcec-wan-chai-glass-wall-window-view-ifc-rainy-central-22-n.jpg` | [HKCEC Wan Chai glass wall window view IFC rainy Central 22-Nov-2012](https://commons.wikimedia.org/wiki/File:HKCEC_Wan_Chai_glass_wall_window_view_IFC_rainy_Central_22-Nov-2012.JPG) | Ceviewach | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) | Central through rain and tinted glass |
| `hkcec-wan-chai-glass-wall-window-view-rainy-central-ifc-22-n.jpg` | [HKCEC Wan Chai glass wall window view rainy Central IFC 22-Nov-2012](https://commons.wikimedia.org/wiki/File:HKCEC_Wan_Chai_glass_wall_window_view_rainy_Central_IFC_22-Nov-2012.JPG) | Ceviewach | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) | The same |
| `hkcenttwrandconvctr.jpg` | [HKCentTwrandConvCtr](https://commons.wikimedia.org/wiki/File:HKCentTwrandConvCtr.jpg) | ætərnal ðrAعon | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) | Thick haze over Wan Chai |
| `hk-conventioncentre.jpg` | [HK ConventionCentre](https://commons.wikimedia.org/wiki/File:HK_ConventionCentre.jpg) | Lawrencekhoo | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | Cloud shadows and mist on the hill behind Wan Chai |
| `convention-centre-hong-kong-9064017367.jpg` | [Convention Centre Hong Kong. (9064017367)](https://commons.wikimedia.org/wiki/File:Convention_Centre_Hong_Kong._%289064017367%29.jpg) | Bernard Spragg. NZ from Christchurch, New Zealand | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) | A storm-lit evening: gold glass under a slate deck |
| `dim06094-15-36-03-46770855005.jpg` | [DIM06094, 15-36-03 (46770855005)](https://commons.wikimedia.org/wiki/File:DIM06094,_15-36-03_%2846770855005%29.jpg) | Дмитрий Овечкин | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0) | Low cloud at night from the Peak, lit from below by the city |
| `hk-central-waterfront-promenade-big-eye-hkow-aia-march-2020-.jpg` | [HK 中西區海濱長廊 Central Waterfront Promenade 香港摩天輪 big eye HKOW AIA March 2020 SS2 01](https://commons.wikimedia.org/wiki/File:HK_%E4%B8%AD%E8%A5%BF%E5%8D%80%E6%B5%B7%E6%BF%B1%E9%95%B7%E5%BB%8A_Central_Waterfront_Promenade_%E9%A6%99%E6%B8%AF%E6%91%A9%E5%A4%A9%E8%BC%AA_big_eye_HKOW_AIA_March_2020_SS2_01.jpg) | Yatmoutat Wani | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | Heavy cloud over the new harbourfront; the wheel’s red hub |
| `hk-central-waterfront-promenade-view-office-buildings-may-20.jpg` | [HK Central 中環 海濱花園 Waterfront Promenade view office buildings May 2020 SS2 02](https://commons.wikimedia.org/wiki/File:HK_Central_%E4%B8%AD%E7%92%B0_%E6%B5%B7%E6%BF%B1%E8%8A%B1%E5%9C%92_Waterfront_Promenade_view_office_buildings_May_2020_SS2_02.jpg) | Gonudomi Saumxi | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | Overcast Central from the harbourfront sites |
| `hong-kong-skyline1.jpg` | [Hong Kong Skyline1](https://commons.wikimedia.org/wiki/File:Hong_Kong_Skyline1.jpg) | Mustang Joe | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) | Dull light on the water and the ferry pier |
| `panoramic-of-hong-kong-island-viwed-from-west-kowloon-waterf.jpg` | [Panoramic of Hong Kong Island viwed from West Kowloon Waterfront](https://commons.wikimedia.org/wiki/File:Panoramic_of_Hong_Kong_Island_viwed_from_West_Kowloon_Waterfront.JPG) | Ceeseven | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | A bright, wet sky from West Kowloon |
| `hkg-hong-kong-hong-kong-convention-and-exhibition-centre-202.jpg` | [(HKG-Hong Kong) Hong Kong Convention and Exhibition Centre 2026-12-08](https://commons.wikimedia.org/wiki/File:%28HKG-Hong_Kong%29_Hong_Kong_Convention_and_Exhibition_Centre_2026-12-08.jpg) | S5A-0043 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0) | The Convention Centre in flat grey light, December 2026 |

### From above

| File | Photograph | Author | Licence | What it informs |
| --- | --- | --- | --- | --- |
| `hong-kong-skylines516.jpg` | [Hong Kong skylines516](https://commons.wikimedia.org/wiki/File:Hong_Kong_skylines516.jpg) | User:Matthias Süßen | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) | Kowloon and the island at low sun: roofs, wakes and dark water |
| `sky100-ank-kumar-infosys-limited-02.jpg` | [Sky100(Ank Kumar, Infosys Limited ) 02](https://commons.wikimedia.org/wiki/File:Sky100%28Ank_Kumar,_Infosys_Limited_%29_02.jpg) | Ank kumar | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | Blue hour from the ICC: windows coming on |
| `sky100-ank-kumar-infosys-limited-07.jpg` | [Sky100(Ank Kumar, Infosys Limited ) 07](https://commons.wikimedia.org/wiki/File:Sky100%28Ank_Kumar,_Infosys_Limited_%29_07.jpg) | Ank kumar | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | The same, later |
| `hong-kong-skyline-157974881.jpg` | [Hong Kong Skyline (157974881)](https://commons.wikimedia.org/wiki/File:Hong_Kong_Skyline_%28157974881%29.jpeg) | Mike | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0) | The city from the Peak under cloud |
| `hong-kong-skyline-162584267.jpg` | [Hong Kong Skyline (162584267)](https://commons.wikimedia.org/wiki/File:Hong_Kong_Skyline_%28162584267%29.jpeg) | Mike | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0) | Dusk from the Peak |
| `cluster-o-scrapers-2889393781.jpg` | [Cluster o' Scrapers (2889393781)](https://commons.wikimedia.org/wiki/File:Cluster_o%27_Scrapers_%282889393781%29.jpg) | cogdogblog | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) | Mid-Levels towers close up: cross-shaped plans, bays, stains, rooftop tanks |
| `hong-kong-skyline-7772603702.jpg` | [Hong Kong skyline (7772603702)](https://commons.wikimedia.org/wiki/File:Hong_Kong_skyline_%287772603702%29.jpg) | bfishadow | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0) | Older flats and newer towers together |
| `central-hong-kong.jpg` | [Central Hong Kong](https://commons.wikimedia.org/wiki/File:Central_Hong_Kong.jpg) | Sebastiandoe5 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | Haze over the north shore from the Peak |

### Landmarks close up

| File | Photograph | Author | Licence | What it informs |
| --- | --- | --- | --- | --- |
| `hong-kong-bank-of-china-tower-14-04-2026.jpg` | [Hong Kong Bank of China Tower 14-04-2026](https://commons.wikimedia.org/wiki/File:Hong_Kong_Bank_of_China_Tower_14-04-2026.jpg) | LN9267 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | Bank of China, April 2026: bracing, reflective glass |
| `hsbc-building-bank-of-china-tower-20170808.jpg` | [HSBC Building & Bank of China Tower 20170808](https://commons.wikimedia.org/wiki/File:HSBC_Building_%26_Bank_of_China_Tower_20170808.jpg) | Suicasmo | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | Bank of China, Cheung Kong Center and HSBC together |
| `bank-of-china-tower-admiralty-hong-kong-3515453408.jpg` | [Bank of China Tower, Admiralty, Hong Kong (3515453408)](https://commons.wikimedia.org/wiki/File:Bank_of_China_Tower,_Admiralty,_Hong_Kong_%283515453408%29.jpg) | Sylvain Kalache from San Francisco, USA | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0) | Bank of China’s foot and braces |
| `hong-kong-22-53042487496.jpg` | [Hong Kong-22 (53042487496)](https://commons.wikimedia.org/wiki/File:Hong_Kong-22_%2853042487496%29.jpg) | Raita Futo from Tokyo, Japan | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0) | Its braces lit white at night |
| `central-hong-kong-53042872560.jpg` | [Central Hong Kong (53042872560)](https://commons.wikimedia.org/wiki/File:Central_Hong_Kong_%2853042872560%29.jpg) | Raita Futo from Tokyo, Japan | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0) | The lit braces with Cheung Kong Center’s points of light |
| `central-hong-kong-53042666184.jpg` | [Central Hong Kong (53042666184)](https://commons.wikimedia.org/wiki/File:Central_Hong_Kong_%2853042666184%29.jpg) | Raita Futo from Tokyo, Japan | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0) | Central at street level after dark: how much light the roads give |
| `hsbc-building-hong-kong-20170808.jpg` | [HSBC Building (Hong Kong) 20170808](https://commons.wikimedia.org/wiki/File:HSBC_Building_%28Hong_Kong%29_20170808.jpg) | Suicasmo | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | HSBC: masts, hangers and the five levels of trusses |
| `hsbc-main-building-18-08-2023-1.jpg` | [HSBC Main Building 18-08-2023(1)](https://commons.wikimedia.org/wiki/File:HSBC_Main_Building_18-08-2023%281%29.jpg) | LN9267 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | HSBC’s front; its red storey |
| `hk-ifc-overview.jpg` | [HK ifc Overview](https://commons.wikimedia.org/wiki/File:HK_ifc_Overview.jpg) | WiNG | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) | Two IFC: crown of fins and stepped corners |
| `hkcec-west-side.jpg` | [HKCEC West Side](https://commons.wikimedia.org/wiki/File:HKCEC_West_Side.jpg) | Ceeseven | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | Convention Centre from the west: layered roofs, glass prow, green water |
| `hkcec-new-wing-in-jun-2016.jpg` | [HKCEC New Wing in Jun 2016](https://commons.wikimedia.org/wiki/File:HKCEC_New_Wing_in_Jun_2016.jpg) | Ceeseven | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | Its roofs from the south-west |
| `central-plaza-light-time-view-201608.jpg` | [Central Plaza Light time view 201608](https://commons.wikimedia.org/wiki/File:Central_Plaza_Light_time_view_201608.jpg) | Wpcpey | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | Central Plaza’s bars and lantern at night |
| `the-center-hong-kong-54182354570.jpg` | [The Center, Hong Kong (54182354570)](https://commons.wikimedia.org/wiki/File:The_Center,_Hong_Kong_%2854182354570%29.jpg) | Mustang Joe | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) | The Center: star plan, steel-blue glass |
| `hong-kong-skyline-in-2105-viewed-from-near-the-victoria-harb.jpg` | [Hong Kong skyline in 2105 - Viewed from near the Victoria Harbour waterfront](https://commons.wikimedia.org/wiki/File:Hong_Kong_skyline_in_2105_-_Viewed_from_near_the_Victoria_Harbour_waterfront.jpg) | Wiki.cullin | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) | Jardine House and the towers round it |
| `jardine-house-17-12-2026.jpg` | [Jardine House 17-12-2026](https://commons.wikimedia.org/wiki/File:Jardine_House_17-12-2026.jpg) | LN9267 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | Jardine House floodlit, 17 December 2026 |
| `central-government-offices.jpg` | [Central Government Offices](https://commons.wikimedia.org/wiki/File:Central_Government_Offices.jpg) | EditQ | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) | The government offices’ door and the green roof before it |
| `central-government-office-and-legislative-council-complex-27.jpg` | [Central Government Office and Legislative Council Complex 27-11-2015](https://commons.wikimedia.org/wiki/File:Central_Government_Office_and_Legislative_Council_Complex_27-11-2015.jpg) | LN9267 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | The door from below |
| `steel-and-garden-flickr-massless.jpg` | [Steel and garden. - Flickr - massless](https://commons.wikimedia.org/wiki/File:Steel_and_garden._-_Flickr_-_massless.jpg) | Chris Wetherell from San Francisco, California | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0) | Lippo Centre’s stacked blocks |
| `lippo-centre-14-04-2026.jpg` | [Lippo Centre 14-04-2026](https://commons.wikimedia.org/wiki/File:Lippo_Centre_14-04-2026.jpg) | LN9267 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | Its podium |
| `20240301-hhl-resized-v.jpg` | [20240301-HHL-resized-V](https://commons.wikimedia.org/wiki/File:20240301-HHL-resized-V.jpg) | Hopewellmarketing | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0) | Hopewell Centre and its new neighbour, 2024 |
| `the-henderson-202505.jpg` | [The Henderson 202505](https://commons.wikimedia.org/wiki/File:The_Henderson_202505.jpg) | 任晏延 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0) | The Henderson, May 2025 |
| `hk-central-connaught-road-central-near-city-hall-view-office.jpg` | [HK Central Connaught Road Central near City Hall view office buildings HSBC HQ n Cheung Kong Center n Bank of China Tower n SCBank HQ March 2026 N13P 01](https://commons.wikimedia.org/wiki/File:HK_Central_Connaught_Road_Central_near_City_Hall_view_office_buildings_HSBC_HQ_n_Cheung_Kong_Center_n_Bank_of_China_Tower_n_SCBank_HQ_March_2026_N13P_01.jpg) | Luksongm MWLLOPPEE | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) | Connaught Road, March 2026 |
| `hk-central-hq-hang-seng-bank-new-hq-building-view-connaught-.jpg` | [HK 中環 Central HQ 恆生銀行 Hang Seng Bank New HQ Building view Connaught Road December 2025 N13P 03](https://commons.wikimedia.org/wiki/File:HK_%E4%B8%AD%E7%92%B0_Central_HQ_%E6%81%86%E7%94%9F%E9%8A%80%E8%A1%8C_Hang_Seng_Bank_New_HQ_Building_view_Connaught_Road_December_2025_N13P_03.jpg) | BASIOO OOMW10 H00CA | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) | The same, December 2025 |
| `hong-kong-observation-wheel-night-view.jpg` | [Hong Kong Observation Wheel Night View](https://commons.wikimedia.org/wiki/File:Hong_Kong_Observation_Wheel_Night_View.jpg) | Hycaefsiam | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | The wheel in pink and white at night |
| `far-view-of-central-star-ferry-pier-and-hong-kong-observatio.jpg` | [Far view of Central Star Ferry Pier and Hong Kong Observation Wheel](https://commons.wikimedia.org/wiki/File:Far_view_of_Central_Star_Ferry_Pier_and_Hong_Kong_Observation_Wheel.JPG) | Ceeseven | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | The harbourfront sites and piers from above |
| `central-pier-1350156645.jpg` | [Central Pier (1350156645)](https://commons.wikimedia.org/wiki/File:Central_Pier_%281350156645%29.jpg) | edwin.11 | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0) | The Central piers’ clock tower |
| `central-pier-7-viewed-from-hong-kong-maritime-museum.jpg` | [Central Pier 7 viewed from Hong Kong Maritime Museum](https://commons.wikimedia.org/wiki/File:Central_Pier_7_viewed_from_Hong_Kong_Maritime_Museum.jpg) | Ceeseven | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | Pier 7: green roof, white frame |
| `central-ferry-pier-6-6-panoramio.jpg` | [Central Ferry Pier 6 中環6號碼頭 - panoramio](https://commons.wikimedia.org/wiki/File:Central_Ferry_Pier_6_%E4%B8%AD%E7%92%B06%E8%99%9F%E7%A2%BC%E9%A0%AD_-_panoramio.jpg) | Bohao Zhao | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0) | Star Ferries at a green-roofed pier; pale green water |
| `hk-star-ferry-tour-view-victoria-harbour-july-2020-ss2-01.jpg` | [HK Star Ferry tour view 維多利亞海港 Victoria Harbour July 2020 SS2 01](https://commons.wikimedia.org/wiki/File:HK_Star_Ferry_tour_view_%E7%B6%AD%E5%A4%9A%E5%88%A9%E4%BA%9E%E6%B5%B7%E6%B8%AF_Victoria_Harbour_July_2020_SS2_01.jpg) | Aveinta Ruremew Gomenitz | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | A Star Ferry’s green and white |
| `a31-night-star-at-central-20190501161645.jpg` | [A31 Night Star at Central (20190501161645)](https://commons.wikimedia.org/wiki/File:A31_Night_Star_at_Central_%2820190501161645%29.jpg) | N509FZ | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | Another at its pier |
| `at-hong-kong-2013-15-cropped.jpg` | [At Hong Kong 2013 15 (cropped)](https://commons.wikimedia.org/wiki/File:At_Hong_Kong_2013_15_%28cropped%29.jpg) | Photograph by Mike Peel (www.mikepeel.net). | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | Edge lights on one tower (its sign is not drawn) |
| `dsc-1138-43525555791.jpg` | [DSC 1138 (43525555791)](https://commons.wikimedia.org/wiki/File:DSC_1138_%2843525555791%29.jpg) | chelsom tsai from TAIPEI, Taiwam | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0) | Dark towers with a few windows |

**Not found:** a photograph of this view in heavy rain at night, of cloud on the Peak from the harbour in sunshine, of noon in midsummer from the harbour, or of
this view after midnight. Hong Kong has no snow. Those conditions are judged against the nearest thing, and [the table](lighting.md#beside-photographs) says which.

## Other sources

- Hong Kong Observatory, [blog on mean sea level and the Principal Datum](https://www.hko.gov.hk/en/blog/00000204.htm); Civil Aviation Department, AIP Hong Kong GEN 2.1: the datum.
- Lands Department, "Explanatory Notes on Geodetic Datums in Hong Kong": the grid's formulae, which the tests work through independently of pyproj.
- Environment and Ecology Bureau: [Charter on External Lighting enhanced](https://www.info.gov.hk/gia/general/202210/28/P2022102800229.htm), 28 October 2022,
  [reply in the Legislative Council](https://www.info.gov.hk/gia/general/202402/21/P2024022100292.htm), 21 February 2024, and [the launch](https://www.info.gov.hk/gia/general/201601/11/P201601110426_print.htm), 11 January 2016.
- Henderson Land, [Central Yards](https://www.hld.com/en/our-news/press-releases/henderson-land-reinvents-central-with-its-global-harbourfront-icon-central-yardsset-to-become-hong-kongs-most-sustainable-district-for-commerce-culture-and-lifestyle-launching-2027), 18 November 2025.
- M. G. Lawrence, "The Relationship between Relative Humidity and the Dewpoint Temperature in Moist Air", Bulletin of the American Meteorological Society, 2005: the base of low cloud.
