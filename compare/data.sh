#!/bin/bash
# Downloads the texts and lists of the benchmarks into compare/data/ (not committed). Sources and licences: TRIAL.md.
set -eu
cd "$(dirname "$0")"
mkdir -p data && cd data
get() { [ -s "$1" ] || curl -fsSL -A "korasiku-benchmarks" -o "$1" "$2"; }
for id in 1342 2600 1184 98; do get "book-$id.txt" "https://www.gutenberg.org/cache/epub/$id/pg$id.txt"; done
get cities500.zip https://download.geonames.org/export/dump/cities500.zip
[ -s cities500.txt ] || unzip -oq cities500.zip
get countries.txt https://download.geonames.org/export/dump/countryInfo.txt
get misspellings.wiki "https://en.wikipedia.org/w/index.php?title=Wikipedia:Lists_of_common_misspellings/For_machines&action=raw"
sparql() { [ -s "$1" ] || curl -fsSL -A "korasiku-benchmarks" -H "Accept: text/tab-separated-values" -G https://query.wikidata.org/sparql --data-urlencode "query=$2" -o "$1"; }
sparql characters.tsv 'SELECT DISTINCT ?name WHERE { VALUES ?w { wd:Q170583 wd:Q161531 wd:Q191838 wd:Q308918 } { ?w wdt:P674 ?c } UNION { ?c wdt:P1441 ?w } { ?c rdfs:label ?name } UNION { ?c skos:altLabel ?name } FILTER(LANG(?name)="en") }'
sparql places-ja.tsv 'SELECT DISTINCT ?name WHERE { ?c wdt:P31/wdt:P279* wd:Q515; wdt:P1082 ?p; rdfs:label ?name FILTER(LANG(?name)="ja" && ?p > 30000) } LIMIT 8000'
for n in 789/card789 773/card773; do :; done
get neko.zip https://www.aozora.gr.jp/cards/000148/files/789_ruby_5639.zip
[ -s neko.txt ] || unzip -p neko.zip '*.txt' | iconv -f CP932 -t UTF-8 | sed -e 's/《[^》]*》//g' -e 's/［＃[^］]*］//g' -e 's/｜//g' > neko.txt
[ -d kubernetes ] || { git clone -q --depth 1 --filter=blob:none --sparse https://github.com/kubernetes/website kubernetes && git -C kubernetes sparse-checkout set content/en/docs/reference/glossary content/en/docs/concepts; }
echo done
