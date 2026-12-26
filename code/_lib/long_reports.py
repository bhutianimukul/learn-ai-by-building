"""Four invented reports of six parts, the facts a summary of each must keep, and the prompts of three ways to summarise.

    REPORTS                       [{"id", "title", "parts": [text], "facts": [...], "stale": {...}, "by_hand": text}]
    check(summary, report)        which facts are kept, which are missing, which numbers are not in the report,
                                  and whether it gives a value that the report itself corrects later

    stuff_prompt(parts, style)                 everything in one request
    map_prompt(part, i, n, style)              one part alone
    reduce_prompt(summaries, style)            the summaries of the parts, joined
    refine_prompt(so_far, part, style)         the summary so far and the next part (so_far is None for the first)

A fact is a sentence for people and a list of patterns for code. All its patterns must be found in the summary.
style is "plain" (only a length) or "keep" (also says what must survive).
"outage" is the practice report. "move", "bakery" and "library" are held out.
We wrote the reports, chose the facts and wrote by_hand, before any model saw them. Companies and people do not exist.
Standard library only. Nothing here calls a model.
"""
import re

WORDS, PART_WORDS = 150, 50          # the lengths that the prompts ask for

REPORTS = [
{
"id": "outage", "split": "dev",
"title": "Review of the ticket shop outage of 14 May",
"parts": [
"""1. What happened
Lantern Tickets sells tickets for concerts and small festivals. On Thursday 14 May the shop stopped taking payments at 10:02, two minutes after the sale for the Harbour Festival opened. Visitors could still browse events and put tickets in a basket, but every attempt to pay ended with the message "please try again later". The team on call saw the first alert at 10:06 and opened an incident at 10:09. The shop took payments again at 11:47, so customers could not pay for 105 minutes. The status page was updated for the first time at 10:31, which is later than our own target of ten minutes. Several people on the call remarked that the sale had been announced for weeks and that the weather was good, and that both had brought more visitors than usual. Nobody had been asked to watch the opening of the sale. The mobile app and the web shop use the same payment service, so both were affected in the same way. The box office at the harbour has its own terminals and kept working all morning.""",
"""2. Effect on customers
The support desk received 640 messages during the day, about eight times the normal number for a Thursday. Most customers asked whether they had been charged. In the first count, made on the evening of 14 May, we estimated that 210 customers had been charged without receiving a ticket. Those customers saw a payment on their bank statement and had no order in their account. Some of them tried again and were charged a second time. The organiser of the Harbour Festival agreed to reopen the sale and to keep 1,500 tickets aside for people whose payment had failed. That offer was sent by email at 16:00 the same day. Most replies to that email were friendly, and a few asked for a phone number, which we do not have. Two local newspapers wrote about the problem on their websites. The communication team answered both with the same short statement. No personal data was lost or shown to other people at any moment, and the data protection officer has confirmed this in writing.""",
"""3. Cause
The payment service keeps a fixed number of open connections to its database. That number was 40. On 12 May a change was released that made each payment hold its connection while it waited for the bank to answer, where it had previously given the connection back. In normal traffic this made no visible difference. When the sale opened, all 40 connections were taken within two minutes, and every new payment had to wait until it was cancelled. The change had passed review and all tests. The tests use a fake bank that answers at once, so none of them could show the problem. The load test, which would have shown it, had been switched off in March because it was slow and nobody had switched it on again. The dashboard did show the number of open connections, on the third tab, where nobody looked for the first half hour. We do not think that any one person made an error that others would not have made. The same change would have been harmless on a quiet day.""",
"""4. What we did on the day
The first idea was that the bank was down, because the errors mentioned a timeout. The bank confirmed at 10:40 that its systems were healthy. The team then restarted the payment service twice, which helped for about a minute each time. At 11:20 an engineer noticed the connection count and compared the last releases. The fix was to roll back the release of 12 May, which was finished at 11:47. The rollback itself took only six minutes, but finding someone with the right to approve it took nineteen, because both people on the list were travelling. During the incident three different chat channels were in use, and the support desk was in none of them. They learned that payments worked again from a customer. The team stayed on the call until 13:00 to watch the numbers. A pizza order arrived at 12:30, which several participants mentioned as the best moment of the day. Notes from the call were kept in a shared document, and this review is based on it.""",
"""5. Money and corrections
The finance team compared every payment of the day with the orders in our system. This replaces the first count in part 2. The final number of customers who were charged without receiving a ticket is 318, not 210, because the first count left out payments made in the mobile app. All of them will get their money back by 22 May, without having to ask. Customers who were charged twice are included in this group. The total amount is 27,400 euros. In addition, the company will pay the organiser of the festival a compensation, and the amount is still being discussed. The bank does not charge us for the refunds. Finance asks that customers are not told to contact their bank themselves, because a refund and a claim at the bank for the same payment can cross each other and take weeks to sort out. The help page has been changed to say so. The figures in this part have been checked by two people and will be used in the report to the board.""",
"""6. Decisions
The group agreed on the following. The load test is switched on again and must pass before every release of the payment service. Ravi owns this and will finish it by 5 June. The payment service will give its connection back while it waits for the bank, and a limit on waiting time will be added, so that a slow bank cannot fill all connections. More people will be able to approve a rollback: the list grows from two to six, and one of them is always on call. No releases of the payment service will be made in the 48 hours before a large sale. The support desk will join the incident channel from the first minute. An idea to move to another database was discussed and rejected for now, because it would not have prevented this outage. A suggestion to show a waiting room when a sale opens was liked by many, and the product team will look at it after the summer. The next review of these points is planned for the first week of July."""],
"facts": [
    (1, "Payments failed on 14 May", [r"14(th)? (of )?May|May 14"]),
    (1, "for 105 minutes, from 10:02 to 11:47", [r"105|10:02.*11:47|1 hour,? (and )?45|hour and (45|forty-five)"]),
    (2, "640 messages reached the support desk", [r"\b640\b"]),
    (2, "1,500 tickets are kept aside for people whose payment failed", [r"1,?500\b"]),
    (3, "The cause: a change released on 12 May", [r"12(th)? (of )?May|May 12"]),
    (3, "Payments held their database connection while they waited, and all 40 were used up",
     [r"(\b40\b|held|hold|taken|used up|ran out|kept)[^.]*connections?|connections?[^.]*(\b40\b|held|hold|taken|used up|ran out|kept)"]),
    (4, "The fix was to roll back the release", [r"roll(ed|ing|s)?[ -]?back|revert"]),
    (4, "Approval of the rollback took 19 minutes, because both approvers were away", 
     [r"\b(19|nineteen)\b|approv[^.]*(travel|away|delay|late|slow)|(travel|away|delay|late|slow)[^.]*approv"]),
    (5, "318 customers were charged without a ticket", [r"\b318\b"]),
    (5, "They get their money back by 22 May", [r"22(nd)? (of )?May|May 22"]),
    (6, "Ravi switches the load test on again by 5 June", [r"load test", r"Ravi|5(th)? (of )?June|June 5"]),
    (6, "No releases of the payment service in the 48 hours before a large sale", [r"48|forty-eight"]),
],
"stale": {"what": "customers charged without a ticket", "old": r"\b210\b", "new": r"\b318\b"},
"by_hand": "On 14 May customers could not pay for 105 minutes, just after the Harbour Festival sale opened. A change released on 12 May made each payment hold its database connection while waiting for the bank, so all 40 were used up. The fix was to roll back the release, but approval took 19 minutes because both approvers were travelling. The support desk got 640 messages. 318 customers were charged without a ticket. They get their money back by 22 May without asking, 27,400 euros in all, and 1,500 tickets are kept aside for people whose payment failed. Decisions: Ravi switches the load test on again by 5 June and it must pass before each release. Six people, not two, may approve a rollback. No releases of the payment service in the 48 hours before a large sale.",
},
{
"id": "move", "split": "held",
"title": "Moving the tea warehouse: report for the board",
"parts": [
"""1. Why we move
Copperleaf Tea has stored and packed its tea in the building on Mill Lane since 2009. The building is now too small. In the autumn we rented two extra halls, and staff drove pallets between three addresses every day. The owner of Mill Lane has also told us that the lease ends on 30 September and will not be extended, because the site will become apartments. We looked at eleven other buildings over the winter. Many were cheaper than the one we chose, but most had no heating, and tea does not keep well in a damp hall. One building had a wonderful view of the river and a leaking roof. The board chose the hall in Northgate at its meeting in February. It has 4,200 square metres on one floor, a dry climate and a bus stop at the door. The sprinklers are new. The neighbours are a printer and a company that repairs lifts, and we have met both. Nobody on the staff will have to travel more than half an hour longer than today, according to a survey that the works council carried out.""",
"""2. The plan and the budget
The move is planned for the weekend of 29 August, when orders are at their lowest. We will stop packing on Thursday evening and expect to pack the first orders in Northgate on Tuesday morning. That leaves four days without shipping. Customers will be told three weeks before. When this plan was written, the budget for the whole move was 180,000 euros, including shelves, transport and a new loading ramp. The moving company was chosen from three offers. It was not the cheapest, but it was the only one that had moved food before and that would work on a Sunday. The packing machines are moved by their manufacturer, because the guarantee ends if anybody else takes them apart. Office furniture stays behind, since most of it is older than the company. The plants in the canteen will go to staff who want them. Every pallet gets a label with a colour for its place in the new hall, so that nobody has to decide anything on the day itself.""",
"""3. Stock and safety
We hold about 900 pallets. A third of these have not moved for a year, and it makes no sense to pay for transport of tea that nobody buys. The sales team will offer the old stock at half price in July. What is left after that goes to the food bank, as long as the date on it allows. Tea with a strong smell, such as the smoked kinds and mint, needs its own closed room, or everything else will taste of it. We learned this in 2015 and do not wish to learn it again. The closed room in Northgate must be ready before the first pallet arrives. The fire department visited the hall in April and asked for one change: a second emergency exit on the east side. Without that exit we do not get a permit. The builder has confirmed that the work takes two weeks. The insurance company was present at the same visit and had no further wishes, which surprised everybody who has dealt with it before.""",
"""4. People
Thirty-four people work in the warehouse and all of them keep their job. Everybody was asked in a personal conversation whether they want to move with us. Two people will retire in the summer and will not be replaced. The working hours change: the early shift will start at 6:30 and not at 6:00, because the first bus reaches Northgate at 6:15. The works council agreed to this on 3 June. People who help on the weekend of the move receive double pay and a free day later in the year. We need twenty volunteers and have fourteen so far. There will be a visit to the new hall for all staff and their families in July, with lunch. Many people asked about parking for bicycles, and there will be a roof over it. One person asked if the old bell can come with us. It can. Training on the new packing line takes one day for each person and is given by the manufacturer in small groups during the last two weeks of August.""",
"""5. News since the plan was written
Three things have changed. First, the ground under the loading ramp turned out to be too soft, and the ramp needs a deeper foundation. The budget in part 2 is therefore no longer right. The board approved a new total of 236,000 euros on 18 June, and this is the number that counts from now on. Second, the computer system for the stock will not be moved at the same time as the pallets. Hanna, who leads the IT team, advised against changing two things in one weekend, and the board followed the advice. The old system will be used in Northgate until November. Third, our largest customer, a chain of supermarkets, has asked for a delivery on the Monday of the moving weekend. We will send that order early, on the Wednesday before, and the customer has agreed. The weather, the roads and the health of the crew remain the usual risks of a move and are not discussed further here. A list of smaller changes is kept by the project office and can be read by anyone.""",
"""6. What the board must decide
The board is asked for two decisions at its meeting on 2 July. The first is about the price of a delay. If the emergency exit is not finished by 14 August, we cannot get the permit in time. The project team proposes to rent the hall on Mill Lane week by week in that case, at 9,000 euros a week, and asks for permission to sign this now. The owner is willing but wants an answer by 10 July. The second is about the two extra halls. Their contracts can be ended with a notice of one month. The team proposes to keep one of them until the end of the year, as a reserve, and to end the other in August. The team has no opinion about the name of the new building, although many suggestions were received, some of them serious. After the meeting, Oskar will send the final plan to all staff. He leads the project and is the person to call with questions. The next report follows in September, after the move."""],
"facts": [
    (1, "The lease on Mill Lane ends on 30 September", [r"30(th)? (of )?September|September 30"]),
    (1, "The new hall is in Northgate", [r"Northgate"]),
    (2, "The move is on the weekend of 29 August", [r"29(th)? (of )?August|August 29"]),
    (2, "There is no shipping for four days", [r"\b(four|4)[ -]days?\b"]),
    (3, "Old stock is sold at half price in July", [r"half[ -](the )?price|50 ?%|half-price"]),
    (3, "Without a second emergency exit there is no permit", [r"\bexit\b"]),
    (4, "All 34 people keep their job", [r"\b(34|thirty-four)\b|(keep|retain)[^.]*\bjobs?\b"]),
    (4, "The early shift starts at 6:30", [r"6[:.]30"]),
    (5, "The budget is 236,000 euros", [r"236,?000"]),
    (5, "The old stock system stays until November", [r"November"]),
    (6, "If the exit is late, Mill Lane costs 9,000 euros a week", [r"9,?000"]),
    (6, "The owner wants an answer by 10 July", [r"10(th)? (of )?July|July 10"]),
],
"stale": {"what": "the budget of the move", "old": r"180,?000", "new": r"236,?000"},
"by_hand": "Copperleaf Tea must leave Mill Lane, where the lease ends on 30 September, and moves to a hall in Northgate on the weekend of 29 August. There is no shipping for four days. The budget is now 236,000 euros. The fire department wants a second emergency exit; without it there is no permit. Old stock is sold at half price in July. All 34 warehouse staff keep their job, and the early shift will start at 6:30. The old stock system stays in use until November, so that two things do not change at once. The board decides on 2 July: may the team rent Mill Lane at 9,000 euros a week if the exit is not finished by 14 August (the owner wants an answer by 10 July), and may it keep one extra hall until the end of the year? Oskar leads the project.",
},
{
"id": "bakery", "split": "held",
"title": "Evening bread: results of the trial in our bakeries",
"parts": [
"""1. The question
Fennel and Rye has 26 bakeries in four towns. All of them close at 18:00, and all of them hear the same complaint: people who work in an office cannot buy fresh bread. From 2 March to 24 April we tried something new. Five shops stayed open until 20:00 on weekdays and baked a second time, at 16:30. The other shops did not change, so that we could compare. The five were chosen because they are close to a station or a large car park, and because their managers wanted to take part. This matters when you read the results: they are probably better places for an evening shop than the average one. The recipe was the same as in the morning. We did not advertise, apart from a sign in the window and a line on the paper bags. A competitor opened a shop near one of the five in the third week, which nobody could have planned. Easter fell inside the trial, and the days around it are left out of all numbers.""",
"""2. Sales
The five shops together sold more than before. In the first version of this report we wrote that their sales rose by 19 percent compared with the same weeks last year. Shops that did not take part sold 3 percent more in the same period, so some of the growth would have come without the trial. Most evening customers bought one loaf and nothing else. The most popular product was the small sourdough, which was sold out before 19:00 on two days out of three. Cake hardly sold at all after 18:00. About 40 percent of the evening customers said that they had never been in the shop before, in a short survey at the till. The survey was done by the staff themselves on quiet evenings, so please treat it with some care. The station shop did best of all. The shop near the car park at the cinema did well only on Fridays. Coffee was not sold in the evening, because the machine has to be cleaned at 17:00 and the cleaning takes an hour.""",
"""3. Costs
A second round of baking needs a baker for four more hours and one more person in the shop. Wages were the largest part of the extra cost, at 71 percent. Energy was lower than we feared, since the ovens were still warm. On average, one evening cost 310 euros in each shop. An evening pays for itself when it brings in about 95 customers. Three of the five shops passed that number in most weeks. The other two, in Aldham and at the cinema, did not reach it in any week except the first. Waste went down, which we had not expected. Bread that is baked at 16:30 is sold the same day, and the shops baked less in the morning to make room for it. The amount of bread thrown away fell by a quarter. The accountant points out that the ovens will need their service earlier if they are used twice a day, and that this is not in the numbers. Nobody knows yet how much earlier. The supplier has promised to look at the ovens in the station shop in the autumn.""",
"""4. Staff
The trial depended on people who were willing to work late. Every evening shift was voluntary and was paid 20 percent more. At first there were more volunteers than places. By the sixth week that had changed, and two managers worked evening shifts themselves to fill the gaps. In conversations afterwards, most bakers said they liked the calm of the afternoon round. Shop staff were less happy. Their main worry was safety: closing alone at 20:00 with cash in the till. After a theft in Aldham on 9 April, we decided that nobody closes a shop alone any more, and this rule now holds for all shops at any hour. Nobody was hurt. Some staff with small children would like to work only evenings, because their partner is at home then. That was a surprise and it may help us to find people. The union was informed before the trial and again after it. It has no objection to evening shifts as long as they stay voluntary.""",
"""5. A correction
After the first version of this report went out, a manager noticed that the gift cards of one shop had been counted twice. We checked all shops again. Sales in the five shops rose by 12 percent, not by the 19 percent given in part 2. The other numbers in this report do not change, because they are based on customers and not on sales. We are sorry for the mistake, and from now on a second person checks the figures before a report is sent. The lower number does not change the picture for the three good shops, which still earn money in the evening. It does change the picture for the plan to open all 26 shops until 20:00. That plan would lose about 5,500 euros a month according to the new calculation, and we no longer recommend it. The spreadsheet with all data is on the shared drive. Anyone who wants to check it is welcome to do so, and there is a prize of one cake for the first person who finds another mistake.""",
"""6. Advice and next steps
We advise the following. The three shops that earn money in the evening, at the station, in Overby and on Queen Street, stay open until 20:00 from 1 June. Aldham and the cinema shop go back to closing at 18:00. The second round of baking moves from 16:30 to 17:00, so that the sourdough lasts longer. Cake is not baked in the evening. We do not open more evening shops this year. In September we choose two new places for a second trial, and this time we choose them by the number of people who walk past after 18:00, and not by who volunteers. Mirela will count passers-by with the help of students in the first two weeks of September. She needs 2,000 euros for that. The management team decides about this advice on 12 May. Until then the evening shops keep closing at 18:00, as they have since the end of the trial. Questions from customers can be answered with the sentence that we are thinking about it, because we are."""],
"facts": [
    (1, "Five shops took part", [r"\b(five|5) (of|shops|bakeries|stores|locations|selected|participating|branches|out)"]),
    (1, "They stayed open until 20:00 and baked a second time", [r"20:00|8 ?(pm|p\.m\.)|8:00"]),
    (2, "Shops outside the trial sold 3 percent more", [r"\b(3|three) ?(%|percent|per cent)"]),
    (2, "40 percent of the evening customers were new", [r"\b40 ?(%|percent|per cent)|forty percent"]),
    (3, "An evening pays for itself at about 95 customers", [r"\b95\b"]),
    (3, "Bread thrown away fell by a quarter", [r"quarter|25 ?%|25 percent"]),
    (4, "Nobody closes a shop alone any more", [r"\balone\b|by (themselves|himself|herself)|on (their|his|her) own|two people"]),
    (4, "Evening shifts are voluntary and paid 20 percent more", [r"volunt|\b20 ?(%|percent|per cent)"]),
    (5, "Sales in the five shops rose by 12 percent", [r"\b12 ?(%|percent|per cent)|twelve percent"]),
    (5, "Opening all 26 shops late would lose about 5,500 euros a month", [r"5,?500"]),
    (6, "Three shops stay open late from 1 June", [r"1(st)? (of )?June|June 1\b"]),
    (6, "The management team decides on 12 May", [r"12(th)? (of )?May|May 12"]),
],
"stale": {"what": "the growth of sales in the five shops", "old": r"\b19 ?(%|percent|per cent)", "new": r"\b12 ?(%|percent|per cent)|twelve percent"},
"by_hand": "Five of the 26 bakeries stayed open until 20:00 and baked a second time each day. Their sales rose by 12 percent, against 3 percent in the other shops. About 40 percent of evening customers were new. An evening costs 310 euros and pays for itself at about 95 customers. Three shops reached that, Aldham and the cinema shop did not. Bread thrown away fell by a quarter. Evening shifts are voluntary and paid 20 percent more. After a theft, nobody closes a shop alone any more. Opening all shops late would lose about 5,500 euros a month, so it is not advised. Advice: the station, Overby and Queen Street stay open until 20:00 from 1 June, the other two stop, and Mirela counts passers-by in September to choose two places for a second trial. The management team decides on 12 May.",
},
{
"id": "library", "split": "held",
"title": "The new lending system of the town library: status after six months",
"parts": [
"""1. Where we are
The town library of Wexcombe replaced its lending system on 6 January. The old one dated from 1998, and its maker no longer existed. Since then, members have borrowed and returned books at machines, and the desk is there for questions. This report describes the first six months, for the town council. In short: lending works, the search on the website does not work well enough, and the project is late. There are nine machines in the main building and one in each of the three branches. In June, 82 percent of all loans went through a machine. We had hoped for 70. The staff at the desk now have time for other work, and the reading hour for children has grown from once a week to three times. The machines speak five languages. The voice of the machine was found unfriendly by some members, and it has been made a little slower. One machine near the entrance is often used by children who only want to hear it speak.""",
"""2. Moving the data
The hardest part was moving the list of books and members from the old system. When we wrote the last report, in April, we believed that 2,300 books were missing from the new list. These are books that stand on the shelf but that the system does not know, so nobody can borrow them or find them on the website. The reason is that the old system allowed two books to share one number, and the new one does not. Volunteers scan the shelves, one room after another, and add what is missing. They have finished the ground floor and the children's room. The data of members came over without loss. However, 1,150 members had no email address in the old system. They get no reminder and have paid fines that they could have avoided. The council of members has complained about this, and rightly so. Old loans from before 2010 were not moved at all, on the advice of the lawyer, because we have no reason to keep them.""",
"""3. The website
Members can search, reserve and renew on the website. Renewing works. Searching is the most common complaint: whoever makes a typing mistake finds nothing at all, and the results are not sorted in a way that anybody understands. The supplier says that a better search is part of version 4, which is expected in October. We have asked for a date in writing and have not received one. Until then, the staff keep a list of the fifty most common wrong spellings and enter them by hand. The website was down twice, once for six hours. The contract says that it may be down for at most four hours in a year. The library has therefore kept back 8,000 euros of the last payment, and the supplier has accepted that. The colours of the site were chosen by a group of members and are widely liked. The site can be used with a screen reader. This was tested by two blind members, who found eleven problems, and all of these have been solved.""",
"""4. Fines and rules
The new system calculates fines on its own, which has led to more fines and to more discussions at the desk. In the first three months the income from fines doubled. That was never the goal. The library wants its books back and does not want to earn money from people who forget. Many libraries in the region have stopped with fines altogether and say that books come back just as well. The library committee discussed this in May. It advises the council to end all fines for children under 16 from 1 September, and to keep the fines for adults for now. This would cost about 3,400 euros a year. Books that are lost must still be paid for. The committee also looked at the loan period, which stays at three weeks. A proposal to allow snacks in the reading room was discussed for longer than all other points together and was not decided. There is a new rule for the use of telephones, and it is the same as the old one, but printed larger.""",
"""5. New numbers
The volunteers finished the second floor last week, and we can now replace the number from April. The number of books missing from the list is 4,100, and not 2,300 as we wrote before, because the second floor had never been counted properly. At the present speed the work will be done in December. With two paid students for ten weeks it would be done before the schools start again, and that costs 6,200 euros. The total cost of the project is so far within the budget. There is also good news. The town of Marle wants to use the same system and to share the costs of support with us from next year. The number of visitors has gone up a little, but the new cafe across the square opened in the same month, so we do not claim that the machines are the reason. The heating in the main building failed for a week in February and the numbers for that week are missing. A graph of all weeks is attached for those who like graphs.""",
"""6. Requests to the council
We ask the council for three things at its meeting on 14 July. The first is the money for the two students, so that all books can be found again when school begins. The second is a decision about the fines for children, as the committee advises. The third is support in the talks with the supplier. The contract can be ended without cost until 31 October. If version 4 has not arrived by then, or if its search is no better, we would like to use that right, and we ask the council to say now that it agrees. Tomas, the head of the library, will be at the meeting to answer questions. He will also bring one of the machines, so that council members can borrow a book on the spot. The next report comes in January, one year after the start. We thank the volunteers, who have scanned more than sixty thousand books, for the most part in silence, and who have asked for nothing but better biscuits."""],
"facts": [
    (1, "The library changed its system on 6 January", [r"6(th)? (of )?January|January 6"]),
    (1, "82 percent of loans go through a machine", [r"\b82\b"]),
    (2, "1,150 members had no email address and get no reminder", [r"1,?150"]),
    (2, "Books are missing because two could share one number in the old system", [r"shar(e|ed|ing)[^.]*numbers?|same number|duplicate"]),
    (3, "Search on the website fails on typing mistakes", [r"search[^.]*(typ|spell|mistake|poor|complain|not work|problem|better|improv)|(typ|spell|mistake|complain|problem|improv|better)[^.]*search"]),
    (3, "The library kept back 8,000 euros because the site was down too long", [r"8,?000"]),
    (4, "Advice: no fines for children under 16 from 1 September", [r"fines?", r"16|1(st)? (of )?September|September 1\b"]),
    (4, "Ending those fines costs about 3,400 euros a year", [r"3,?400"]),
    (5, "4,100 books are missing from the list", [r"4,?100"]),
    (5, "Two students could finish the work before school starts, for 6,200 euros", [r"6,?200"]),
    (6, "The council decides on 14 July", [r"14(th)? (of )?July|July 14"]),
    (6, "The contract can be ended without cost until 31 October", [r"31(st)? (of )?October|October 31"]),
],
"stale": {"what": "books missing from the list", "old": r"2,?300", "new": r"4,?100"},
"by_hand": "Wexcombe library replaced its lending system on 6 January. 82 percent of loans now go through a machine. Three problems remain. 4,100 books are missing from the list, because the old system let two books share one number; two students could add them before school starts, for 6,200 euros. 1,150 members had no email address and get no reminder. Search on the website finds nothing after a typing mistake, and a better one is expected in October, without a written date. The library kept back 8,000 euros because the site was down too long. On 14 July the council is asked to pay the students, to end fines for children under 16 from 1 September (about 3,400 euros a year), and to agree that the library may leave the contract, which is free until 31 October, if the new search does not arrive.",
},
]
REPORT = {r["id"]: r for r in REPORTS}

KEEP = (" Keep the decisions, the dates, the amounts, and who must do what."
        " If a later part corrects a number, give only the corrected number.")
_STYLE = {"plain": "", "keep": KEEP}


def _ask(text):
    return [{"role": "user", "content": text}]


def stuff_prompt(parts, style="plain"):
    return _ask(f"Summarise the report below for a colleague who has not read it. Write at most {WORDS} words of plain "
                f"text.{_STYLE[style]}\n\nReport:\n\n" + "\n\n".join(parts) + "\n\nSummary:")


def map_prompt(part, i, n, style="plain"):
    return _ask(f"Below is part {i} of {n} of a report. Summarise this part for a colleague who has not read it. "
                f"Write at most {PART_WORDS} words of plain text.{_STYLE[style]}\n\nPart {i}:\n\n{part}\n\nSummary:")


def reduce_prompt(summaries, style="plain"):
    joined = "\n\n".join(f"Part {i}: {text}" for i, text in enumerate(summaries, 1))
    return _ask(f"Below are short summaries of the {len(summaries)} parts of one report, in order. Join them into one "
                f"summary for a colleague who has not read the report. Write at most {WORDS} words of plain text."
                f"{_STYLE[style]}\n\n{joined}\n\nSummary:")


def refine_prompt(so_far, part, style="plain"):
    if so_far is None:
        return _ask(f"Below is the first part of a report. Summarise it for a colleague who has not read it. "
                    f"Write at most {WORDS} words of plain text.{_STYLE[style]}\n\nFirst part:\n\n{part}\n\nSummary:")
    return _ask("Below are a summary of a report so far, and the next part of the report. Rewrite the summary so that it "
                "covers the next part as well and keeps what was already there. "
                f"Write at most {WORDS} words of plain text.{_STYLE[style]}\n\nSummary so far:\n\n{so_far}\n\n"
                f"Next part:\n\n{part}\n\nNew summary:")


def _found(pattern, text):
    return re.search(pattern, text, re.I | re.S) is not None


_WORDS = ("zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen "
          "seventeen eighteen nineteen twenty").split()
_TENS = "thirty forty fifty sixty seventy eighty ninety".split()


def numbers(text):
    """Every number written with digits, without its thousands commas. "10:02" gives 10 and 02."""
    return set(re.findall(r"\d+", re.sub(r"(?<=\d),(?=\d{3})", "", text)))


def known_numbers(report):
    """The numbers of a report: digits, number words ("nineteen", "thirty-four") and the numbers of its parts."""
    text = " ".join([report["title"], *report["parts"]])
    known = numbers(text) | {str(int(n)) for n in numbers(text)}
    lower = text.lower()
    known |= {str(i) for i, word in enumerate(_WORDS) if re.search(rf"\b{word}\b", lower)}
    for i, tens in enumerate(_TENS, 3):
        for unit in re.findall(rf"\b{tens}\b(?:-([a-z]+))?", lower):
            known.add(str(i * 10 + (_WORDS.index(unit) if unit in _WORDS else 0)))
    return known


def check(summary, report):
    kept = [patterns_all(fact, summary) for fact in report["facts"]]
    stale = report["stale"]
    return {
        "kept": [i for i, ok in enumerate(kept) if ok],
        "missing": [i for i, ok in enumerate(kept) if not ok],
        "not_in_report": sorted(numbers(summary) - known_numbers(report)),
        "stale": _found(stale["old"], summary) and not _found(stale["new"], summary),
        "both": _found(stale["old"], summary) and _found(stale["new"], summary),
        "words": len(summary.split()),
    }


def patterns_all(fact, summary):
    return all(_found(pattern, summary) for pattern in fact[2])
