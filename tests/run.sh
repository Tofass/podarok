#!/bin/bash
# Все проверки разом, около минуты. bash tests/run.sh
cd "$(dirname "$0")/.." || exit 1
bad=0;node tests/card.js | grep -v '^ok' ; [ "${PIPESTATUS[0]}" = 0 ] || bad=1
pids=();for t in "menu.js ru 1280 800" "menu.js tr 390 780" "gift.js en 1280 800" "gift.js ru 390 780";do timeout 110 node tests/$t & pids+=($!);done
for p in "${pids[@]}";do wait "$p" || bad=1;done
[ $bad = 0 ] && echo 'ВСЁ ХОРОШО' || echo 'ЕСТЬ ОШИБКИ';exit $bad
