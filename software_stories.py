"""Olven's original software explainers. The narrator never receives the UI copy."""
import re

SERVICES = {
    "Full-stack systems": "checkout retries, inventory races, booking conflicts, payment reconciliation, API design",
    "DevOps": "rollback decisions, safe migrations, runaway cloud cost, release automation",
    "Web and mobile": "offline sync, app performance, signup friction, accessible product design",
    "Custom software": "duplicate work, approvals, CRM integrations, manual handoffs, missed orders",
    "Game development": "multiplayer latency, matchmaking, game saves, responsive controls",
    "IT services": "restore tests, continuity planning, account provisioning, workstation recovery",
}

# Each shot contains a short editorial heading and the actual state of the
# example product. Keep the reader's inference separate from the speaker's.
CHECKOUT = {
    "service": "Full-stack systems", "slug": "retry-safe-checkout",
    "title": "How did a six-dollar latte cost you twelve?",
    "poster": ["ONE TAP", "TWO CHARGES"],
    "beats": [
        "Six bucks for a latte. So why did you pay twelve?",
        "Your payment went through. The confirmation? Lost on the way back.",
        "You tapped once. Your app got impatient and quietly tried again.",
        "Without a way to recognize the retry, the server can charge you twice. Ouch.",
        "Here's the trick. Give each checkout a unique ticket number. Every retry carries that same number.",
        "The server remembers the result and sends back the original receipt. Want a second latte? That gets a fresh number.",
    ],
    "frames": [
        ["receipt","One tap.","Card activity","Coffee order","− $6.00","Coffee order","− $6.00"],
        ["trace","The missing reply","Payment accepted","Store","Bank","Reply lost","Timeout"],
        ["trace","An automatic retry","Same basket","App","Store","Attempt 02","Sent"],
        ["ledger","Two purchases?","Payment log","Order A","Paid","Order B","Paid"],
        ["ledger","One checkout ID","Retry protection","Request 01","ID 7F2","Request 02","ID 7F2"],
        ["receipt","Charged once.","Final receipt","Latte","$6.00","Retry","$0.00"],
    ],
}
RELEASE = {
    "service":"DevOps", "slug":"release-without-outage",
    "title":"How do you ship a bug without breaking every order?",
    "poster":["BAD RELEASE","STORE STILL OPEN"],
    "beats":[
        "Imagine finding a checkout bug on the busiest day of the year.",
        "The last thing you want is every customer testing your newest code at once.",
        "So you send a small share of traffic to the new version first.",
        "The old version keeps taking orders. On the new one, card payments start failing.",
        "Now you can route those shoppers back while the team fixes the bug.",
        "That's a canary release. The trick is measuring completed orders, because a broken checkout can still load perfectly.",
    ],
    "frames":[
        ["receipt","Checkout failed","Online store","Cart","3 items","Payment","Error"],
        ["ledger","Two versions","Release history","Stable","v1","Candidate","v2"],
        ["split","Start small","Live traffic","Stable","95%","Candidate","5%"],
        ["split","Payment errors","Example failure rate","Stable","1%","Candidate","25%"],
        ["split","Route back","Live traffic","Stable","100%","Candidate","0%"],
        ["ledger","What matters?","Health checks","Page loads","Pass","Orders","Check"],
    ],
}
OFFLINE = {
    "service":"Web and mobile", "slug":"offline-draft-sync",
    "title":"Why your app forgot twenty minutes of work",
    "poster":["ONE DEAD ZONE","REPORT GONE"],
    "beats":[
        "An inspector finishes a report in a basement. Upstairs, it's gone.",
        "The app needed a connection to save, and nobody had tested it underground.",
        "A better app writes every edit to the phone first.",
        "But what if someone in the office changed the same report while you were offline?",
        "When the connection comes back, compare the version you started with against the server's copy.",
        "If both changed, keep both drafts and ask which edits to merge. That's the part a save icon can't promise.",
    ],
    "frames":[
        ["receipt","Report missing","Inspection","Draft","Offline","Server","Empty"],
        ["trace","No signal","Upload pending","Phone","Cloud","Signal lost","Offline"],
        ["ledger","Save locally","Field report","Report","On device","Upload","Queued"],
        ["ledger","Two edits","Revision history","On device","v4 + edit","In office","v5"],
        ["trace","Back online","Check versions","Phone","Cloud","Conflict","Review"],
        ["receipt","Keep both drafts","Merge review","Local edit","Saved","Office edit","Saved"],
    ],
}
GAME = {
    "service":"Game development", "slug":"online-game-prediction",
    "title":"Why your game pulls you back through a doorway",
    "poster":["ALREADY INSIDE","THEN BACK OUT"],
    "beats":[
        "Ever made it through a door in a game, then snapped right back outside?",
        "Waiting for the server before every step would make your controls feel sluggish.",
        "So your device predicts where you'll land while your input travels across the network.",
        "Sometimes the server knows something you don't. Another player already closed that door.",
        "Your game corrects your position and plays your newer inputs again from there.",
        "That little jump is the price of making the first step feel instant.",
    ],
    "frames":[
        ["ledger","Back outside","Match replay","Local player","Inside","Server","Outside"],
        ["trace","Round trip","Movement","Player","Server","Waiting","Input"],
        ["trace","Predict first","Local movement","Client","Server","Move","Pending"],
        ["ledger","Same doorway","World state","Local copy","Open","Server","Closed"],
        ["trace","Replay inputs","Correction","Server","Client","Position","Synced"],
        ["ledger","The tradeoff","Multiplayer","First step","Instant","Correction","Later"],
    ],
}
WORKFLOW = {
    "service":"Custom software", "slug":"quote-approval-version",
    "title":"Who approved the extra zero on this invoice?",
    "poster":["EXTRA ZERO","SAME APPROVAL"],
    "beats":[
        "You approve a quote for five hundred dollars. Accounting gets an invoice for five thousand.",
        "Nobody approved the higher price. Someone edited the quote after you signed off.",
        "The software remembered your approval, but forgot which version you actually read.",
        "Adding another approver won't help if both signatures follow the same editable record.",
        "Store the approved version separately. When the total changes, ask for a fresh decision.",
        "Now accounting can trace the exact price back to the person who approved it.",
    ],
    "frames":[
        ["receipt","Extra zero","Supplier quote","Approved","$500","Invoice","$5,000"],
        ["ledger","After signoff","Quote history","Original","$500","Edit","$5,000"],
        ["ledger","Wrong version","Approvals","Status","Approved","Version","Missing"],
        ["trace","Same record","Review queue","Buyer","Finance","Revision","Shared"],
        ["ledger","Freeze the price","Quote history","Version 1","Locked","Version 2","Review"],
        ["receipt","Audit trail","Approved quote","Version 1","$500","Version 2","Pending"],
    ],
}
RESTORE = {
    "service":"IT services", "slug":"backup-restore-test",
    "title":"Your backup passed. Can you actually recover?",
    "poster":["BACKUP PASSED","RESTORE FAILED"],
    "beats":[
        "Your backup ran every night. Then a disk failed, and nobody could open the files.",
        "The backup software had copied everything it was told to copy.",
        "But the application also needed a configuration file stored on another drive.",
        "Checking the backup log again would never have exposed that missing dependency.",
        "Restore into an isolated environment and have someone complete a normal task.",
        "If the team can't open yesterday's invoice, you haven't proved the business can recover.",
    ],
    "frames":[
        ["ledger","Can you recover?","Nightly job","Copy","Passed","Restore","Failed"],
        ["split","Files copied","Backup report","Selected","100%","Failed","0%"],
        ["ledger","Missing file","Restore set","Database","Present","App config","Missing"],
        ["trace","A blind spot","Backup log","Disk A","Archive","Disk B","Excluded"],
        ["trace","Recovery drill","Test environment","Archive","Test app","Restore","Ready"],
        ["receipt","Real proof","Invoice archive","Last invoice","Opened","Test","Passed"],
    ],
}
ORIGINALS = (CHECKOUT, RELEASE, OFFLINE, WORKFLOW, GAME, RESTORE)



def validate_story(story):
    if not isinstance(story,dict) or story.get("service") not in SERVICES:
        raise ValueError("Choose an Olven software service")
    beats, frames = story.get("beats"), story.get("frames")
    if not isinstance(beats,list) or not isinstance(frames,list) or len(beats)!=6 or len(frames)!=6:
        raise ValueError("Six narrative beats and six product states required")
    if not re.fullmatch(r"[a-z0-9-]{4,64}",str(story.get("slug",""))) or not 8<=len(story.get("title",""))<=58:
        raise ValueError("Invalid story slug or headline")
    if len(story.get("poster",[]))!=2 or any(not isinstance(t,str) or not t.strip() or len(t)>22 for t in story["poster"]):
        raise ValueError("Two short poster lines required")
    narrative = " ".join(str(b) for b in beats)
    if not re.search(r"\b(apps?|software|websites?|web|mobile|browsers?|databases?|servers?|cloud|backups?|deployments?|game|multiplayer|sync|code|payments?|checkout|automation|workflow|api|cache|releases?|devices?|passwords?|invoices?|files?|data|retries|orders?|dashboard|network|users?|logins?|updates?)\b", narrative, re.I):
        raise ValueError("Explain a software problem, its cause and the change to the system")
    if len({f[0] for f in frames if isinstance(f,list) and f})<2:
        raise ValueError("Show more than one product state")
    for beat,frame in zip(beats,frames):
        if not isinstance(frame,list) or len(frame)!=7 or frame[0] not in ("trace","ledger","split","receipt"):
            raise ValueError("Invalid product frame")
        if any(not isinstance(t,str) or not t.strip() or len(t)>limit for t,limit in zip(frame[1:],(24,24,16,12,16,12))):
            raise ValueError("Use short product labels")
        if frame[0]=="split" and not all(re.fullmatch(r"(?:100|[0-9]{1,2})%",v) for v in frame[4::2]):
            raise ValueError("Split views need percentages")
        minimum = 5 if story in ORIGINALS else 16
        if not isinstance(beat,str) or not minimum<=len(beat.split())<=36:
            raise ValueError("Use conversational phrases")
        if re.search(r"\b(on (the )?screen|look (at|again)|we see|you can see|this animation|tabletop|miniature|watch (as|this)|zoom in|the camera|the diagram|notice how|the graphic|lights up|red arrow|here we have)\b",beat,re.I):
            raise ValueError("Explain the cause instead of describing the frame")
        vocabulary=lambda text: re.findall(r"[a-z0-9]+",text.lower())
        labels=set(vocabulary(" ".join(frame[1:])))
        spoken=vocabulary(beat)
        if sum(w in labels for w in spoken)/len(spoken)>.64:
            raise ValueError("Narration repeats the interface")
    if story not in ORIGINALS and not 145<=len(narrative.split())<=180:
        raise ValueError("Target 145 to 180 spoken words")


def next_original(memory):
    used={e.get("topic_slug") for e in memory.get("entries",[])}
    return next((s for s in ORIGINALS if s["slug"] not in used),None)


def writer_prompt(memory, seq, founder=None, service=None):
    service=service or list(SERVICES)[seq%len(SERVICES)]
    recent=[e.get("headline") for e in memory.get("entries",[])[-50:]]
    return f"""Write an original Olven Technologies story about {service}: {SERVICES[service]}.
Audience: a founder or product owner. Give them a specific, counterintuitive answer
to a problem they recognize. Start with the customer's loss or surprise. Explain
the invisible software decision that caused it, why the obvious fix fails, and
what an engineer would change. End on a useful takeaway. Every line should work
as audio alone. Tell it to one curious friend. Give the listener a concrete
puzzle in the first breath. Reveal the cause by the second beat. Use one playful
aside or a familiar analogy, then show where that analogy stops. Close by
returning to the opening example with a surprising test the listener can try.
Alternate short reactions with longer explanations. Let punctuation cue pauses. No visual directions,
reading labels, generic technology trivia, staged physical demonstrations,
sales pitches, invented client results, hashtags or exclamation marks. Illustrate
with a hypothetical product. Write numbers as spoken words. Avoid these stories: {recent}.
Founder input when available (use only supported software facts): {founder}.
Return JSON only: service (exactly {service}), slug (kebab case), title (<=58 chars),
poster (two short phrases, <=22 chars each), beats (six strings, 20-34 words each, hook under twelve words followed by a specific example in beat one,
150-170 words total), frames (six arrays). Each array has exactly seven strings:
[kind, heading, app name, left label, left value, right label, right value].
Use receipt or ledger for records, split for two percentages such as 95% and 5%,
trace for a request [trace,heading,event,sender,receiver,outcome,status].
Headings and app names <=24 chars, labels <=16, values <=12. Use at least two
kinds. Each frame stays on its matching spoken beat. Name the specific object or
transaction in that beat in the frame. Put the first spoken state on the left,
the later result on the right. Match every amount, unit, status and name in
the speech exactly. Never illustrate a different scenario. No markdown."""

# Keep the short studio scripts intact for the standalone checkout film.
EXTENSIONS = {
    "retry-safe-checkout": [
        "You ordered one drink, got one cup, and somehow bought the world's most expensive splash of oat milk.",
        "Think of the moment your phone drops the café Wi-Fi as you walk outside.",
        "From the phone's point of view, silence could mean the payment never reached the shop.",
        "Both requests look perfectly reasonable. Even the amount is the same as your usual order.",
        "The server claims that number before it starts work, and passes it to the payment provider too.",
        "One number per order, however many times the network hiccups."],
    "release-without-outage": [
        "People are filling their carts, the sale clock is ticking, and you've got a fix ready.",
        "What if your fix works beautifully on a laptop and breaks on an older phone?",
        "Pick a consistent group of shoppers so nobody switches versions halfway through paying.",
        "Compare completed purchases in each group. A dip across both could mean the bank is having trouble.",
        "Before you try again, check whether any payments are still processing so customers can safely finish.",
        "So what would you measure before opening the doors to everyone?"],
    "offline-draft-sync": [
        "Twenty minutes of notes, three photos, and a signature. Would you enjoy asking for that signature twice?",
        "The keyboard worked, the photos appeared, and the inspector had every reason to think the job was done.",
        "It also keeps a list of changes waiting to travel, even if the battery dies before the elevator arrives.",
        "Maybe they fixed the address while you added a photo. Those two changes can happily coexist.",
        "Two different corrections to the same safety finding deserve a human decision.",
        "Saving locally and sharing with the team are two separate promises."],
    "quote-approval-version": [
        "Would you trust your memory or the little green check beside your name?",
        "Maybe a supplier changed the quantity. A perfectly ordinary edit just turned into a very expensive surprise.",
        "Imagine signing the bottom of a shopping list while somebody keeps adding items at the top.",
        "Try changing one line after both people click approve. Can the payment still go out?",
        "At payment time, check that the invoice matches the approved snapshot, including the quantities and currency.",
        "And when someone asks where the extra zero came from, you can point to the exact edit."],
    "online-game-prediction": [
        "You can practically hear your teammates laughing. So who moved you, and why was it backwards?",
        "Try tapping a key and waiting for a reply from another city before your foot even lifts.",
        "It keeps a short history of those inputs, like a tiny replay of your last few moves.",
        "By the time the official answer gets back, you've already taken two more steps.",
        "Small differences can blend away over a few frames. A solid wall makes that much harder to hide.",
        "Next time it happens, remember that you briefly played two different versions of the same second."],
    "backup-restore-test": [
        "You've got an hour before the shop opens and a queue of orders waiting to ship.",
        "The test even checked that the saved bytes matched the originals. So where did recovery fall apart?",
        "Without it, the app couldn't find the database, even with every order sitting safely inside.",
        "It's like checking that every piece of luggage arrived and forgetting to check who has the keys.",
        "Start a timer when the outage begins. Stop it when the first order actually prints.",
        "Now repeat the drill with the missing file included and see how much time you get back."],
}

def performance(story):
    if story in ORIGINALS:
        return [f"{a} {b}" for a,b in zip(story["beats"],EXTENSIONS[story["slug"]])]
    return story["beats"]
