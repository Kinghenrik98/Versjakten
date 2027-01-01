import sys
url,key=(sys.argv[1],sys.argv[2]) if len(sys.argv)>2 else ("__SUPABASE_URL__","__SUPABASE_KEY__")
import time
# tk.js = ⚔️ Tidernas krig (egen fil, läggs in på platsen __TK__ i mallen)
# torn.js = 🧱 Babels torn (egen fil, läggs in på platsen __TORN__ – före __TK__ så att bara mallens eget ställe byts)
# tab_head.js / tab.css / tab.js = 📱 surfplatta/iPad (2027-01-01): skalning i <head>, layout sist i stilmallen, rityta/Måla-passning i skriptet
base=open('beta_template.html').read().replace('\n__TABHEAD__\n','\n'+open('tab_head.js').read()+'\n',1).replace('\n/*__TABCSS__*/\n','\n'+open('tab.css').read()+'\n',1).replace('\n__TABJS__\n','\n'+open('tab.js').read()+'\n',1).replace('\n__TORN__\n','\n'+open('torn.js').read()+'\n',1).replace('__TK__',open('tk.js').read()).replace('__BUILD__',time.strftime('%Y%m%d%H%M%S')).replace('__DATA__',open('data.json').read()).replace('__SUPABASE_URL__',url).replace('__SUPABASE_KEY__',key)
# betan finns igen sedan 2026-12-15: beta_index.html kopieras till ../beta/index.html (IS_BETA = true, sparar inga poäng)
kids=base
base=base.replace('__KIDS__','false')
open('beta_index.html','w').write(base.replace('__IS_BETA__','true'))
# barnsidan (2026-12-22): samma bygge som betan men KIDSPAGE = true -> kopieras till ../barn/index.html (+ pwa/manifest_barn.json som ../barn/manifest.json)
open('barn_index.html','w').write(kids.replace('__KIDS__','true').replace('__IS_BETA__','true').replace('<title>Versjakten BETA</title>','<title>Versjakten för barn</title>'))
open('main_index.html','w').write(base.replace('__IS_BETA__','false').replace('<title>Versjakten BETA</title>','<title>Versjakten</title>'))
print(len(base))
open('admin_index.html','w').write(open('admin_template.html').read().replace('__SUPABASE_URL__',url).replace('__SUPABASE_KEY__',key))
