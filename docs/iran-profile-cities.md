# Profile city list
`assets/iran-profile-cities.json` is a separately licensed dataset (GPL-3.0, see iran-profile-cities-LICENSE.txt), adapted from sajaddp/list-of-cities-in-Iran v3.1.2, commit 0c3b77bb294b7a9c45ce6cd815a107b8065b6192.
Source: https://github.com/sajaddp/list-of-cities-in-Iran/tree/0c3b77bb294b7a9c45ce6cd815a107b8065b6192
The adaptation groups the `name` field from `dist/json/cities-filtered.json` by `province_id` using `dist/json/provinces.json`, removes duplicate city names within each province, sorts the resulting names, and omits all other fields. The upstream data represents the register through the end of 1404 as documented by the source. City lists are for profile selection, not administrative determinations.
