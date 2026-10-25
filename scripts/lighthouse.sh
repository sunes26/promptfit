#!/usr/bin/env bash
# 사용법: bash scripts/lighthouse.sh [base_url] [path ...]  — 운영 빌드 서버를 먼저 띄운다.
BASE=${1:-http://localhost:3400}; shift
PATHS=${@:-"/ /courses/beginner/be-specific /guides/chatgpt/meeting-notes-action-items /prompts"}
CHROME=${CHROME_PATH:-"/c/Program Files/Google/Chrome/Application/chrome.exe"}
mkdir -p .figma-cache/lh
for p in $PATHS; do
  n=$(echo "page$p" | tr '/' '_')
  CHROME_PATH="$CHROME" npx --yes lighthouse@12 "$BASE$p" --quiet --chrome-flags="--headless=new" \
    --only-categories=performance,accessibility,best-practices,seo --output=json --output-path=".figma-cache/lh/$n.json" >/dev/null 2>&1
  node -e "const r=require('./.figma-cache/lh/$n.json');const c=r.categories;const f=r.audits['network-requests'].details.items.filter(i=>i.resourceType==='Font');console.log('$p', Object.values(c).map(x=>x.title.split(' ')[0]+':'+Math.round(x.score*100)).join(' '), '| LCP', r.audits['largest-contentful-paint'].displayValue, 'CLS', r.audits['cumulative-layout-shift'].displayValue, 'TBT', r.audits['total-blocking-time'].displayValue, '| total', Math.round(r.audits['total-byte-weight'].numericValue/1024)+'KB', 'fonts', f.length+'/'+Math.round(f.reduce((a,b)=>a+b.transferSize,0)/1024)+'KB')"
done
