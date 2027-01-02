# Runs the real quiz/quizzes.html with a stand-in Firebase. Needs: pip install playwright pillow; npm install
import json, io, sys, os
from PIL import Image
from playwright.sync_api import sync_playwright
def png(w, h):
    b = io.BytesIO(); Image.new('RGB', (w, h), '#eee').save(b, 'PNG'); return b.getvalue()
IMG = 'https://firebasestorage.googleapis.com/v0/b/x/o/q%%2F%s?alt=media&token=ab-12'
def tag(name, x, y): return '{{img:' + json.dumps({"src": IMG % name, "marks": [{"type": "marker", "x": x, "y": y, "label": "A", "target": "t"}]}) + ':img}}'
Q = {"title": "T", "duration": 30, "timeLimit": 30, "questions": [
  {"id": "1", "question": "Bio {{bio:{\"diagram\":\"eye\"}:bio}} " + tag('wide', .25, .5), "options": {"A": "{{smiles:CCO}}", "B": "{{phy:{\"kind\":\"pulley\"}:phy}}", "C": "text", "D": tag('tall', .5, .2)}, "answer": "A", "explanation": "{{rxn:C=C>HBr>CCBr}}"},
  {"id": "2", "question": "Plain question", "options": {"A": "a", "B": "b", "C": "c", "D": "d"}, "answer": "B", "explanation": "e"}]}
STUB = """(()=>{const Q=%s,user={uid:'u1',displayName:'S',email:'s@x.in',getIdToken:async()=>'t'};window.writes=[];
const snap=d=>({exists:!!d,data:()=>d,id:'t1',docs:[],empty:true,size:0,forEach(){}});
const ref=p=>({id:'t1',doc:i=>ref(p+'/'+(i||'new')),collection:c=>ref(p+'/'+c),where(){return this},orderBy(){return this},limit(){return this},
get:async()=>snap(p==='quizzes/t1'?JSON.parse(JSON.stringify(Q)):null),set:async()=>writes.push(p),update:async()=>writes.push(p),delete:async()=>{},add:async()=>(writes.push(p),ref(p+'/n')),onSnapshot:()=>()=>{}});
const db={collection:ref,settings(){},enablePersistence:async()=>{},batch:()=>({set(){},update(){},commit:async()=>{}}),runTransaction:async f=>f({get:r=>r.get(),set(){},update(){}})};
const auth={currentUser:user,onAuthStateChanged:c=>(setTimeout(()=>c(user),50),()=>{}),setPersistence:async()=>{},getRedirectResult:async()=>({}),signInAnonymously:async()=>({user})};
const F=()=>db;F.FieldValue={serverTimestamp:()=>0,increment:n=>n,arrayUnion:(...a)=>a};F.FieldPath={documentId:()=>'id'};F.Timestamp={now:()=>0};
const A=()=>auth;A.Auth={Persistence:{LOCAL:1}};A.GoogleAuthProvider=function(){};
window.firebase={apps:[],initializeApp(){this.apps.push(1)},app:()=>({}),auth:A,firestore:F};})();""" % json.dumps(Q)
def route(r):
    u = r.request.url
    if u.startswith('http://q.test/'):
        p = u[14:].split('?')[0]
        return r.fulfill(path=p) if os.path.isfile(p) else r.fulfill(status=404)
    if 'firebase-app-compat' in u: return r.fulfill(body=STUB, content_type='text/javascript')
    if 'gstatic.com/firebasejs' in u: return r.fulfill(body='', content_type='text/javascript')
    if '@rdkit' in u: return r.fulfill(path='node_modules/@rdkit/rdkit/dist/' + u.split('/')[-1], headers={'Access-Control-Allow-Origin': '*'})
    if 'firebasestorage' in u: return r.fulfill(body=png(800, 400) if 'wide' in u else png(300, 900), content_type='image/png')
    if 'tailwindcss' in u: return r.fulfill(body="window.tailwind={};document.head.insertAdjacentHTML('beforeend','<style>.hidden{display:none!important}</style>')", content_type='text/javascript')
    if 'translate' in u: return r.fulfill(body='[[["TR","x"]]]', content_type='application/json')
    r.abort()
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(viewport={'width': 375, 'height': 800}); errs = []
    g.on('pageerror', lambda e: errs.append(str(e)[:120])); g.on('dialog', lambda d: d.accept())
    g.route('**/*', route); g.goto('http://q.test/quiz/quizzes.html?' + (sys.argv[1] if len(sys.argv) > 1 else 'uid=t1'))
    g.wait_for_timeout(5000)
    print('errors', errs[:4])
    print('svg', g.locator('svg[role=img]').count(), 'raw', '{{' in g.inner_text('body'), 'width', g.evaluate('document.body.scrollWidth'))

    print(g.inner_text('body')[:300].replace('\n', ' | '))
    def click(i):
        l = g.locator('#' + i)
        if l.count() and l.is_visible(): l.click(); g.wait_for_timeout(1200); return True
        return False
    if g.locator('#pre-quiz-consent-checkbox').is_visible(): g.check('#pre-quiz-consent-checkbox')
    for i in ['pre-quiz-continue-btn', 'btn-start-custom', 'proctor-fallback-normal-btn']:
        if i.startswith('proctor'): g.evaluate("document.getElementById('proctor-fallback-normal-btn').classList.remove('hidden')")
        if not click(i): print('not shown', i)
    print('now', g.evaluate("[...document.querySelectorAll('button')].filter(e=>e.offsetParent).map(e=>e.id).slice(0,12)"))
    def state(name):
        print(name, 'svg', g.locator('svg[role=img]:visible').count(), 'raw', '{{' in g.inner_text('body'), 'width', g.evaluate('document.body.scrollWidth'), 'warn', '⚠' in g.inner_text('body'))
    if g.locator('#quiz-container').is_hidden(): g.evaluate('if (!questions.length) questions = allQuestions.slice(); timeLeft = 600; startQuizSession()'); g.wait_for_timeout(2500)  # skips the camera step
    state('question'); g.screenshot(path='/tmp/q.png')
    for m in g.locator('svg[aria-label="annotated diagram"]:visible').all():
        s = m.bounding_box(); c = m.locator('circle').bounding_box()
        print('mark at', round((c['x'] + c['width']/2 - s['x'])/s['width'], 2), round((c['y'] + c['height']/2 - s['y'])/s['height'], 2))
    opt = g.locator('button:has(svg):visible').first
    if opt.count(): opt.click(); print('selected class', opt.get_attribute('class')[-60:])
    click('next-btn'); state('next')
    click('prev-btn'); state('previous')
    g.evaluate('window.isOfflineNormalTestAttempt = () => false; submitQuiz()'); g.wait_for_timeout(3000)
    click('tab-detailed'); state('review'); print('result', g.evaluate("({hidden: quizEls.container.classList.contains('hidden'), text: document.body.innerText.replace(/\\s+/g,' ').match(/.{0,40}(Score|Accuracy|Correct).{0,40}/i)?.[0]})")); print('translated', g.evaluate("translateText('Name {{smiles:CCO}} and {{phy:{}:phy}} now', 'hi')")); print('writes', g.evaluate('writes'))
    print(g.inner_text('body')[:500].replace('\n', ' | ')); print('errors', errs[:4])
    assert not errs and 'user_results/u1/attempts' in g.evaluate('writes'), 'quiz flow failed'
