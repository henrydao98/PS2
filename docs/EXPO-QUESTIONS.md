# EXPO questions

Every way we expect a visitor to type what the caller says in the three EXPO scenarios (FigJam → *EXPO SCRIPT*).
Generated from `src/data/expoQuestions.ts` by `npm run check:questions -- --write`, which also checks that each one opens the screen below.

“After …” marks a follow-up: typed right after an answer on that topic, so it can leave the topic out. The answer then says it was read as a follow-up.

## Scenario 1 · A tree in the garden

### Opening line

> Hi, I have a big tree in my garden and it blocks all the light. I want to chop it down. Can I just do that?

**Opens:** Their words are matched to “kapvergunning” and “Narrow this answer” opens · `flow:tree`

- Hi, I have a big tree in my garden and it blocks all the light. I want to chop it down. Can I just do that?
- I have a big tree in my garden and it blocks all the light
- I want to chop down the tree in my garden
- can I chop down a tree in my garden?
- Can I just chop down the tree in my back garden?
- chop down a tree
- chop down tree garden
- cut down a tree
- can I cut down my tree?
- cutting down a tree in my garden
- remove a tree from my garden
- can I remove the tree in my garden?
- get rid of a tree in my garden
- take down a tree
- fell a tree
- can I fell the tree in my back garden?
- tree blocks the light
- the tree in my garden blocks all the sunlight
- big tree in my garden, too much shade
- the tree in my garden is too big
- am I allowed to cut down a tree?
- is it allowed to cut down a tree in my own garden?
- do I need permission to cut down a tree?
- do I need a permit to cut down a tree?
- permit to cut down a tree
- tree felling permit
- tree removal permit
- tree permit
- I just want to know if I’m allowed to chop down a tree in my garden
- kapvergunning
- kap vergunning
- boom kappen
- boom in mijn tuin kappen
- mag ik mijn boom kappen?
- mag ik een boom in mijn achtertuin weghalen?
- boom omhakken
- boom verwijderen uit de tuin
- grote boom in de tuin neemt al het licht weg
- heb ik een vergunning nodig om een boom te kappen?

### Caller details typed into the search instead of the narrow panel · after a tree answer

> “The back garden.” · “About 15 centimetres.” · “It’s my own house.”

**Opens:** Back to the tree answer, where the four questions are filled in on the left · `flow:tree`

- the back garden
- back garden
- not that thick, about 15 centimetres
- about 15 cm
- the trunk is 15 cm
- it’s my own house
- I am the owner
- achtertuin
- ongeveer 15 centimeter

### Caller gives the address

> “Statenlaan 84.”

**Opens:** The address is found and remembered for the rest of the call; after a tree answer the WebGIS check shows protected cityscape Statenkwartier · `address`

- Statenlaan 84
- statenlaan 84
- Statenlaan 84, Den Haag
- Statenlaan 84 2582GS

### “My neighbour didn’t need anything”

> A permit? My neighbour cut down his tree a few years ago and he didn’t need anything.

**Opens:** Direct answer: the rules changed on 1 January 2024 · Open earlier version · `answer:tree-rule-change`

- A permit? My neighbour cut down his tree a few years ago and he didn’t need anything.
- my neighbour cut down his tree and didn’t need a permit
- my neighbor didn’t need a permit for his tree
- why did my neighbour not need a permit for his tree?
- neighbour cut down a tree without a permit
- did the tree rules change?
- did the rules change for cutting down trees?
- when did the rules for trees change?
- tree rules before 2024
- old rules for cutting down a tree
- bomenverordening
- earlier version of the tree rules
- new tree rules Environment Act
- omgevingswet bomen
- mijn buurman had geen vergunning nodig voor zijn boom
- zijn de regels voor bomen veranderd?
- regels boom kappen veranderd

### “My neighbour didn’t need anything” — right after the tree answer · after a tree answer

> A permit? My neighbour … didn’t need anything.

**Opens:** Same answer, read as a follow-up on the tree · `answer:tree-rule-change`

- A permit? My neighbour did it a few years ago and he didn’t need anything.
- my neighbour didn’t need a permit
- he didn’t need anything
- why didn’t my neighbour need one?
- did the rules change?
- what were the rules before?
- mijn buurman had niks nodig

### “What does replant mean?”

> You said I have to replant. What does that mean?

**Opens:** Difficult term: herplantplicht — a new tree within 12 months · `answer:herplantplicht`

- You said I have to replant. What does that mean?
- what does replant mean?
- what is a duty to replant?
- duty to replant
- herplantplicht
- what is herplantplicht?
- what does herplantplicht mean?
- do I have to plant a new tree?
- must I plant a new tree after cutting it down?
- replanting duty
- replacement tree
- how soon do I have to replant?
- wat is herplantplicht?
- wat betekent herplantplicht?
- moet ik een nieuwe boom planten?
- herplanten

### “Only my house, or the whole street?”

> Is it only my house that is protected, or the whole street?

**Opens:** Answer on the map: protection is for the whole area · Open in WebGIS · `map:protected`

- Is it only my house that is protected, or the whole street?
- is the whole street protected?
- is my street protected?
- is only my house protected?
- which area is protected?
- is my house in a protected area?
- protected area Statenkwartier
- where is the protected area?
- where are the protected trees?
- map of protected trees
- hoofdboomstructuur
- is de hele straat beschermd?
- welk gebied is beschermd?
- waar staan de beschermde bomen?

### “Only my house, or the whole street?” — right after the tree answer · after a tree answer

> Is it only my house that is protected, or the whole street?

**Opens:** The protected-area map, read as a follow-up on the tree · `map:protected`

- is it only my house?
- or the whole street?
- the whole street?
- protected cityscape
- beschermd stadsgezicht
- is it protected?

### End of the call

> Okay, so I apply for the permit first. Thank you!

**Opens:** Direct answer: how to apply for the kapvergunning · `answer:tree-apply`

- how do I apply for a tree felling permit?
- how do I apply for a kapvergunning?
- apply for a permit to cut down a tree
- where do I apply for a tree permit?
- how long does a tree felling permit take?
- what does a tree felling permit cost?
- kapvergunning aanvragen
- hoe vraag ik een kapvergunning aan?

### End of the call — right after the tree answer · after a tree answer

> Okay, so I apply for the permit first.

**Opens:** How to apply, read as a follow-up on the tree · `answer:tree-apply`

- Okay, so I apply for the permit first?
- how do I apply?
- where do I apply?
- how long does it take?
- hoe vraag ik het aan?
- how much does it cost?
- how much do I have to pay?
- is it free?
- wat kost het?

## Scenario 2 · Clearing out mum’s flat

### Opening line, in the caller’s words

> Hi, my mum just moved to a care home and I’m clearing out her flat. There is a lot of old furniture. What can I do with it?

**Opens:** No match → “Did you mean”: waste (broad word), moving house, second-hand shop · `nomatch:didyoumean:waste`

- Hi, my mum just moved to a care home and I’m clearing out her flat. There is a lot of old furniture. What can I do with it?
- my mum moved to a care home, what can I do with her furniture?
- my mother moved into a nursing home
- clearing out my mum’s flat
- clearing out a flat
- clear out my mother’s apartment
- empty my mum’s flat
- emptying a house after someone moves to a care home
- the flat has to be empty by the end of the month
- old furniture
- what can I do with old furniture?
- get rid of old furniture
- take away furniture
- throw away furniture
- dispose of furniture
- furniture removal
- house clearance
- meubels weg
- oude meubels weggooien
- huis leeghalen
- woning leegruimen
- mijn moeder gaat naar een verzorgingshuis, wat doe ik met de meubels?
- inboedel opruimen
- throw away old stuff
- I want to throw everything away
- get rid of all her stuff
- what do I do with all her things?
- clean out the apartment
- empty the house
- we need to clear the flat
- my mom moved out and there is a lot of stuff
- spullen weggooien
- alles moet weg
- oude spullen kwijt
- huis ontruimen

### Opening, in their own words, with a waste word

> I want to throw all the trash out.

**Opens:** The broad word they used (“trash”) → topics on the left → Bulky waste · `topics:waste`

- throw trash away
- I want to throw all the trash out
- i want to throw the trash out
- throw out the trash
- take out the trash
- where can I throw away my trash?
- too much trash in the flat
- how do I get rid of my rubbish?
- lots of rubbish to get rid of
- get rid of garbage
- where does the garbage go?
- garbage disposal
- dispose of waste
- so much junk
- afval weggooien
- ik wil al het afval weggooien
- waar kan ik mijn vuilnis kwijt?
- troep opruimen

### Picks the broad word

**Opens:** “waste” is a broad word → topics on the left → Bulky waste · `topics:waste`

- waste
- Waste
- afval
- rubbish
- garbage
- trash
- junk
- vuilnis

### Hint: “Is that bulky waste?”

> It’s mostly big things, like a sofa and cupboards. Is that bulky waste?

**Opens:** Results for the official word grofvuil · `results:grofvuil`

- It’s mostly big things, like a sofa and cupboards. Is that bulky waste?
- is a sofa bulky waste?
- bulky waste
- grofvuil
- grof vuil
- grofafval
- big items
- large items like a sofa
- old sofa
- mattress
- cupboards
- wardrobe
- a bed with a mattress
- A sofa, a bed with a mattress, two cupboards and a fridge
- oude bank en kasten
- matras weg
- throw away a couch
- how do I throw away a mattress
- get rid of a bed
- bank weggooien

### “Can the municipality pick it up? And when?”

> Can the municipality come and pick it up? And when?

**Opens:** Direct answer: free pickup, up to 2 m³, on the fixed day for the area; at the end of the month 2 to 3 weeks · `answer:bulky-pickup`

- Can the municipality come and pick it up? And when?
- can the municipality pick it up?
- does the municipality collect old furniture?
- can you pick up the furniture?
- bulky waste pickup
- book a bulky waste pickup
- how do I book a bulky waste pickup?
- How do I book a bulky waste pickup?
- pick up bulky waste
- collect a sofa
- how long until they pick up bulky waste?
- is the bulky waste pickup free?
- how much bulky waste can they take?
- how many m3 can be picked up?
- grofvuil ophalen
- grofvuil laten ophalen
- Hoe laat ik grofvuil ophalen?
- kan de gemeente mijn meubels ophalen?
- grofvuil afspraak maken

### “Can they pick it up?” — right after the waste answer · after a waste answer

> Can the municipality come and pick it up? And when?

**Opens:** Same answer, read as a follow-up on bulky waste · `answer:bulky-pickup`

- can they come and get it?
- and when?
- when can it be picked up?
- about a small van full
- my mum does, I’m arranging it for her
- kunnen ze het ophalen?
- how much does it cost?
- does it cost anything?
- is it free?
- wat kost het?

### “Too late — where is the closest place?”

> That is too late, the flat has to be empty this month. Can I bring it somewhere myself? Where is the closest place?

**Opens:** Answer on the map: the 3 drop-off points; with Statenlaan 84 the closest is Uitenhagestraat, 2.7 km · 2D / 3D · `map:dropoff`

- That is too late, the flat has to be empty this month. Can I bring it somewhere myself? Where is the closest place?
- can I bring bulky waste somewhere myself?
- where can I bring bulky waste myself?
- where can I take my old furniture?
- where can I drop off furniture?
- nearest drop-off point
- where is the nearest waste drop-off point?
- closest recycling centre
- recycling center near me
- where is the dump?
- can I take it to the tip myself?
- waste drop-off
- opening hours of the drop-off point
- can I bring my furniture with a van?
- afvalbrengstation
- milieustraat
- waar kan ik grofvuil zelf wegbrengen?
- dichtstbijzijnde afvalbrengstation
- grofvuil wegbrengen

### “Too late — where is the closest place?” — right after the waste answer · after a waste answer

> That is too late … Where is the closest place?

**Opens:** The drop-off map, read as a follow-up on bulky waste · `map:dropoff`

- that is too late
- where is the closest place?
- where is the closest one?
- can I bring it myself?
- can I bring it somewhere myself?
- it has to be gone this month
- waar kan ik het zelf brengen?

### “And her old fridge?”

> And her old fridge, can that go there too?

**Opens:** Nothing is written down → don’t guess, report the missing information · `nomatch:nothing-written`

- And her old fridge, can that go there too?
- can the fridge go too?
- what about the fridge?
- old fridge
- fridge
- can I bring a fridge to the drop-off point?
- does the municipality pick up a fridge?
- freezer
- washing machine
- electrical appliances
- white goods
- koelkast
- mag de koelkast ook mee?
- oude koelkast weg
- vriezer
- wasmachine

### Which day at this address

**Opens:** Answer on the map: collection areas and their pickup day · `map:wasteareas`

- which day is bulky waste picked up?
- welke dag wordt grofvuil opgehaald?
- pickup day for bulky waste
- ophaaldag grofvuil
- what day do they collect bulky waste in Scheveningen?

## Scenario 3 · Help for dad

### Opening line

> Hello, I’m calling about my dad. He is 82 and he can’t get up the stairs anymore. Can he get a stairlift, or some help at home?

**Opens:** Direct answer: yes, through the Wmo. No map — it is about a person · `answer:wmo-help`

- Hello, I’m calling about my dad. He is 82 and he can’t get up the stairs anymore. Can he get a stairlift, or some help at home?
- my dad can’t get up the stairs anymore
- my father is 82 and can’t climb the stairs
- my dad needs help at home
- my father is old and needs help
- care for my dad
- help for my elderly father
- my dad is 82
- my father needs a stairlift
- my dad fell
- mijn vader heeft hulp nodig
- hulp voor mijn vader
- vader kan de trap niet meer op
- My father is 82, lives alone and can’t do the stairs anymore. Can the municipality help?
- can he get a stairlift?
- stairlift
- stair lift
- help at home
- help at home for my father
- help for my elderly father
- my mum can’t do the stairs anymore
- my dad lives alone and needs help
- elderly parent needs help at home
- he fell and can’t manage at home anymore
- support at home
- home adjustments for an elderly person
- household help
- care at home for elderly
- wheelchair
- mobility scooter
- I heard there is something called Wmo. Is that for this?
- Wmo
- Wmo aanvragen
- mijn vader kan de trap niet meer op
- traplift
- traplift aanvragen
- hulp thuis
- huishoudelijke hulp
- hulp voor mijn oude vader
- mijn vader is 82 en woont alleen

### Caller details typed into the search · after a care answer

> “Yes, he has lived here all his life.” · “No. I live in Groningen.” · “I’m his daughter.”

**Opens:** Back to the Wmo answer, where “Narrow this answer” takes these details · `answer:wmo-help`

- yes, he has lived here all his life
- he lives in Den Haag
- no, I live in Groningen, so I can’t come every day
- family can’t help
- I’m his daughter
- I am his son

### “A keukentafelgesprek? What is that?”

> Sorry, a what? A ‘keukentafelgesprek’? What is that?

**Opens:** Difficult term explained: a talk at home about what help he needs · `answer:keukentafelgesprek`

- Sorry, a what? A ‘keukentafelgesprek’? What is that?
- keukentafelgesprek
- keuken tafel gesprek
- what is a keukentafelgesprek?
- kitchen table talk
- kitchen-table conversation
- what is a kitchen table talk?
- does someone come to his home?
- who comes to the house to talk?
- Wmo home visit
- wat is een keukentafelgesprek?

### “Who is the CAK? What does Wmo mean?”

> And who is the CAK? You also said Wmo. What do those mean?

**Opens:** The abbreviations, with their meaning in plain words · `abbr:CAK,Wmo`

- And who is the CAK? You also said Wmo. What do those mean?
- what do CAK and Wmo mean?
- CAK and Wmo
- wat betekenen CAK en Wmo?

### “Who is the CAK?”

**Opens:** Abbreviation: CAK · `abbr:CAK`

- who is the CAK?
- what is the CAK?
- CAK
- what does CAK mean?
- what does CAK stand for?
- C-A-K
- C.A.K.
- he got a letter from the CAK
- wat betekent CAK?
- wie is het CAK?

### “What does Wmo mean?”

**Opens:** Abbreviation: Wmo · `abbr:Wmo`

- what does Wmo mean?
- what does Wmo stand for?
- what is the Wmo?
- wat betekent Wmo?
- wat is de Wmo?

### “What does BRP mean?”

**Opens:** Abbreviation: BRP · `abbr:BRP`

- what does BRP mean?
- BRP
- wat is de BRP?

### “How much will he have to pay per month?”

> How much will he have to pay per month?

**Opens:** Two sources disagree (€21.80 and €20.60): say the newest amount, say it is being checked, report the conflict · `answer:wmo-cost`

- How much will he have to pay per month?
- how much does he have to pay?
- how much does the Wmo cost?
- what does a stairlift cost?
- does he have to pay for the stairlift?
- personal contribution
- personal contribution Wmo
- eigen bijdrage
- eigen bijdrage Wmo
- monthly contribution for help at home
- hoeveel moet hij per maand betalen?
- wat kost de Wmo?
- wat kost een traplift?

### “How much per month?” — right after the Wmo answer · after a care answer

> How much will he have to pay?

**Opens:** Same answer, read as a follow-up on help at home · `answer:wmo-cost`

- how much will it cost?
- how much per month?
- is it free?
- does he have to pay?
- what does it cost?
- hoeveel kost het?

### “Can I arrange this for him?”

> Can I arrange this for him, or does he have to call himself?

**Opens:** Yes: a family member can make the report (People usually ask this next) · `answer:wmo-family`

- Can I arrange this for him, or does he have to call himself?
- can I arrange this for him?
- does he have to call himself?
- can I make the report for my father?
- can I apply for my dad?
- can family apply on his behalf?
- apply on behalf of my father
- Great, then I would like to report it for him.
- I would like to report it for him
- how do I make a Wmo report?
- mag ik de melding doen voor mijn vader?
- kan ik dit voor hem regelen?
- moet hij zelf bellen?

### “Can I arrange this for him?” — right after the Wmo answer · after a care answer

> Can I arrange this for him?

**Opens:** Same answer, read as a follow-up on help at home · `answer:wmo-family`

- can I do it for him?
- can I do this for him?
- can I call for him?
- can I report it?

### “What is this called in Dutch?” · after a care answer

> My dad only reads Dutch. What is this called in Dutch, so I can write it down for him?

**Opens:** Translate: the Dutch words to write down, and the answer in Dutch · `translate:care`

- My dad only reads Dutch. What is this called in Dutch, so I can write it down for him?
- what is this called in Dutch?
- what is it in Dutch?
- Dutch word for stairlift
- translate to Dutch
- translate
- in Dutch please
- he only reads Dutch
- can you show it in Dutch?
- hoe heet dit in het Nederlands?
- vertaal

### “What is this called in Dutch?” — without a topic before it

**Opens:** Translate: pick the topic, or switch the screen to Dutch · `translate:none`

- what is this called in Dutch?
- translate to Dutch

---

414 phrasings in 33 groups.
