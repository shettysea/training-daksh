"use strict";
/* All session content lives here. Edit text freely; keep every slide id unique.
   Slide types: teach (layouts: hero, compare, cards, list, box), poll (multi:true allows several), scale, quiz, words (lead = sentence with a blank),
   wall (seed = text shown above), qa, prompt, classify, estimate, tokenlab, task, lab (widget: tokenizer | embed | predict | cost), break, board, end.
   Fields: id, type, title, sub, notes (presenter only), min (planned minutes). Block dur = minutes for the block; slide mins are scaled to fit. */

const BLOCKS = [
  { id: "A", title: "How are you using ChatGPT?", dur: 20, slides: [
    { id: "a-welcome", type: "teach", layout: "hero", join: true, title: "How GPT Really Works", sub: "Prompt better, spend less",
      points: ["Open the link on your phone or laptop and enter the code", "Keep your AI tool open in another tab", "Your answers appear on the big screen, so type honestly"],
      notes: "Welcome in 2 minutes. Wait for the joined count to climb. Say: this is a working session. You will type, vote and play all day.", min: 2 },
    { id: "a-where", type: "poll", multi: true, title: "Where do you use ChatGPT or another AI tool?", sub: "Pick all that apply.",
      options: ["Lecture preparation", "Question papers and assessment", "Research and writing", "Accreditation and admin documents", "Emails and communication", "Personal tasks outside work", "Not regularly yet"],
      notes: "Read the top three aloud. Ask one person why. Do not judge any answer.", min: 2 },
    { id: "a-freq", type: "poll", title: "How often do you use AI at work?", options: ["Daily", "A few times a week", "About once a week", "Rarely"], min: 1 },
    { id: "a-plan", type: "poll", title: "Which plan are you on?", options: ["Free", "Paid, personal", "Paid by my institution", "Not sure"],
      notes: "Free and paid plans both have usage limits. This sets up the token section later.", min: 1 },
    { id: "a-constant", type: "wall", title: "What do you ALWAYS ask AI to do?", sub: "Your constant use. One line each, up to 3.", max: 3,
      notes: "Read 5 or 6 aloud. Group them: writing, planning, questions, summaries. These are your headline use cases for the day.", min: 4 },
    { id: "a-feel", type: "words", title: "One word for the answers you usually get", sub: "Up to three words. Honest ones.", max: 3,
      notes: "Expect: generic, long, helpful, wrong, robotic. Pause on any negative word. That is the gap we will close.", min: 2 },
    { id: "a-retry", type: "poll", title: "How many tries do you need to get a usable answer?", options: ["1", "2 to 3", "4 to 6", "7 or more"],
      notes: "This number is your hidden cost in time and tokens. We will aim to bring it to 1 or 2 by the end of today.", min: 1 },
    { id: "a-conf0", type: "scale", tag: "pre", n: 5, title: "How well do you understand what happens inside ChatGPT?", lo: "Not at all", hi: "Very well",
      notes: "Baseline. We return to this at the end.", min: 1 },
    { id: "a-prompt0", type: "prompt", tag: "before", title: "Prompt clinic: your usual prompt", sub: "Type a prompt you used last week, or one you would normally type.",
      notes: "Show the average RCTF score. Most prompts score 1 or 2 out of 4. Say it is the norm. We re-score the same task after the framework.", min: 4 },
    { id: "a-agenda", type: "teach", layout: "cards", title: "Today in four moves",
      cards: [["1", "How GPT works", "Tokens, meaning, context, prediction"], ["2", "Why it fails you", "And why you keep retrying"], ["3", "A framework that holds", "RCTF for consistent output"], ["4", "Your own system", "Workflows, assistants, accreditation, research"]],
      notes: "Promise: leave with fewer retries, lower token use, and a saved set of prompts for your own subject.", min: 2 }
  ] },

  { id: "B", title: "How GPT works", dur: 60, slides: [
    { id: "b-intro", type: "teach", layout: "cards", steps: 4, title: "Four things happen every time you press Enter",
      cards: [["1", "Tokenise", "Your text is cut into chunks"], ["2", "Embed meaning", "Each chunk becomes a point on a map of meaning"], ["3", "Read context", "Chunks look at each other to decide what matters"], ["4", "Predict", "It picks the next chunk, adds it, and repeats"]],
      notes: "Reveal one card at a time. Say: GPT is a next-chunk predictor. Everything else follows from that.", min: 2 },
    { id: "b-ac1", type: "words", lead: "The student submitted the ____", title: "Finish the sentence", sub: "One word.", max: 1,
      notes: "Show the most common words. Ask: why these? Nobody told you the rules, you predicted from patterns.", min: 2 },
    { id: "b-ac2", type: "words", lead: "In a thermodynamics viva, the student submitted the ____", title: "Finish it again, with more context", sub: "One word.", max: 1,
      notes: "Compare with the first cloud. Context moved the likely words. This is the whole idea behind prompting.", min: 2 },
    { id: "b-acteach", type: "teach", title: "You just did what GPT does", points: ["You predicted the likeliest next word from the context", "More context changed your guess", "GPT does this with chunks called tokens, trained on a huge amount of text"], min: 2 },
    { id: "b-chain", type: "wall", seed: "The BMC announced a new rule for garbage segregation in Mumbai.", title: "Add ONE sentence to the story", sub: "Read the line above and continue it.", max: 1,
      notes: "Read the story aloud in order of arrival. Point out how each sentence was shaped by everything before it. That is context-conditioned prediction.", min: 5 },
    { id: "b-tok1", type: "teach", title: "Step 1: Tokenisation", points: ["GPT does not see letters or words. It sees tokens", "A token is a chunk: a word, part of a word, a space or a symbol", "Usage limits, credits and bills are all counted in tokens"], min: 2 },
    { id: "b-toklab", type: "lab", widget: "tokenizer", title: "Tokenizer lab", sub: "Type anything and see how GPT cuts it up.",
      notes: "Try: strawberry. The same sentence in English and Marathi. A number like 1234567. A wordy prompt and its trimmed version. Ask people to try their own language.", min: 6 },
    { id: "b-tokq", type: "quiz", title: "Why does AI often miscount the letters in a word like strawberry?",
      options: ["It is careless", "It sees chunks, not letters", "It cannot count at all", "The word is too rare"], correct: 1,
      why: "It sees pieces like st, raw, berry, so the spelling inside each piece is hidden from it.", min: 1 },
    { id: "b-est1", type: "estimate", title: "How many tokens is this sentence?", sub: "The student submitted the assignment.", answer: 6, unit: "tokens", min: 2, notes: "Reveal: 6 with the GPT-4o tokenizer. Words and the full stop each become a token." },
    { id: "b-est2", type: "estimate", title: "And this one, in Marathi?", sub: "विद्यार्थ्याने असाइनमेंट सबमिट केले", answer: 11, unit: "tokens", min: 2, notes: "Reveal: 11 with the GPT-4o tokenizer, almost double. Same meaning, more tokens. Then ask what it means for Hindi or Marathi prompts." },
    { id: "b-tokwhy", type: "teach", layout: "cards", title: "Why tokens matter to you",
      cards: [["$", "Cost", "Plans and APIs count tokens"], ["अ", "Language", "Hindi and Marathi can use more tokens for the same meaning"], ["↔", "Length", "Your prompt and the answer both count"], ["◎", "Window", "Every chat has a limit on how much it can hold at once"]], min: 2 },
    { id: "b-emb1", type: "teach", title: "Step 2: Meaning as a map", points: ["Each token becomes a long list of numbers called an embedding", "Words used in similar ways sit close together: exam, test, assessment", "This is how GPT links a viva with an oral exam without a dictionary"], min: 2 },
    { id: "b-emblab", type: "lab", widget: "embed", title: "The meaning map", sub: "Click a word. See its nearest neighbours.", notes: "Illustrative 2D picture. Real embeddings have thousands of dimensions.", min: 4 },
    { id: "b-embq", type: "quiz", title: "Which word sits closest to syllabus on a meaning map?", options: ["Curriculum", "Cricket", "Traffic", "Monsoon"], correct: 0, why: "They are used in the same kinds of sentences, so their points sit close together.", min: 1 },
    { id: "b-ctx1", type: "teach", title: "Step 3: Context decides what matters", points: ["One word, many meanings: bank, current, cell, power, table", "GPT reads all tokens together and weighs which ones matter for the next one", "Your prompt IS the context. Thin context gets a generic guess"], min: 2 },
    { id: "b-ctxwall", type: "wall", title: "A word from your subject that means two things", sub: "For example current, stress, model, function.", max: 2, notes: "Pick two or three and show how context settles the meaning. That is what GPT does with your prompt.", min: 3 },
    { id: "b-pred1", type: "teach", title: "Step 4: Predict, append, repeat", points: ["GPT scores every possible next token with a probability", "It picks one, not always the top one, and adds it to the text", "Then it repeats, one token at a time, until the answer is done"], min: 2 },
    { id: "b-predlab", type: "lab", widget: "predict", title: "Prediction lab", sub: "Change the context. Change the temperature. Sample ten times.", notes: "The numbers are illustrative, written for teaching, not taken from a real model. The behaviour is real.", min: 6 },
    { id: "b-predq", type: "quiz", title: "You send the same prompt twice and get different answers. Why?",
      options: ["GPT is broken", "It samples from probabilities, so outputs can vary", "It remembers you changed your mind", "The server is busy"], correct: 1,
      why: "Picking from a probability list means the same input can produce different words. Clear prompts narrow the list.", min: 1 },
    { id: "b-train", type: "teach", layout: "cards", title: "Where did it learn this?",
      cards: [["1", "Pre-training", "Predict the next token across a huge amount of text"], ["2", "Tuning", "Adjusted with human feedback to be helpful and polite"], ["3", "Patterns, not a database", "It has seen patterns, not a verified list of facts"], ["4", "No live lookup", "Unless search is switched on in your tool"]], min: 3 },
    { id: "b-recap", type: "classify", title: "Which step is it?", sub: "Tap one for each. Submit when all are answered.", labels: ["Tokenise", "Meaning", "Context", "Predict"],
      items: [
        { t: "The word is cut into st, raw, berry", a: 0, why: "Cutting text into chunks is tokenisation." },
        { t: "Exam and test sit close together on the map", a: 1, why: "Closeness of meaning is the embedding step." },
        { t: "Power means something else next to motor than next to politics", a: 2, why: "Neighbouring tokens settle meaning." },
        { t: "One token is chosen from a list of probabilities", a: 3, why: "Choosing the next token is prediction." },
        { t: "Marathi text uses more chunks than English", a: 0, why: "Chunking depends on the language." },
        { t: "Giving your syllabus changes the answer", a: 2, why: "Your prompt is the context." }
      ], min: 3 },
    { id: "b-wall2", type: "wall", title: "One thing that surprised you about how GPT works", max: 1, min: 2 }
  ] },

  { id: "C", title: "Tokens are your credits", dur: 25, slides: [
    { id: "c-why", type: "teach", layout: "cards", title: "Tokens are your credits",
      cards: [["F", "Free plans", "A message cap that resets"], ["P", "Paid plans", "A higher cap, not unlimited"], ["A", "API and institutional use", "Billed per token"], ["T", "Time", "Long answers take longer to read and check"]], min: 2 },
    { id: "c-hist", type: "teach", title: "The hidden multiplier: chat history", points: ["Every new message resends the whole chat so far", "A 10-message chat processes far more tokens than 10 fresh messages", "Long chats also lose accuracy as they fill up", "New task, new chat"], min: 2 },
    { id: "c-lab", type: "lab", widget: "cost", title: "Token cost lab", sub: "Vague start plus corrections, against one clear prompt.", notes: "Use the defaults first. Then change the number of corrections. Set the price to your own plan or API rate.", min: 8 },
    { id: "c-habits", type: "poll", multi: true, title: "Which of these do you do often?", sub: "Pick all that apply.",
      options: ["Paste a whole document for a small question", "Keep one chat open for everything", "Write long polite introductions", "Ask again hoping for a better answer", "Re-explain my context every time"], min: 2 },
    { id: "c-diet", type: "tokenlab", title: "Token diet challenge", sub: "Rewrite this prompt in as few tokens as you can. It must keep every requirement.",
      base: "Hello ChatGPT, I hope you are doing well today. I was wondering if you could possibly help me out with something. I am a teacher and I teach second-year engineering students, and I would really appreciate it if you could kindly create for me some questions on the topic of thermodynamics, maybe around ten or so, if that is not too much trouble. It would be great if you could also put them in a table. Thank you so much in advance!",
      must: [["second-year", "second year", "2nd year"], ["10", "ten"], ["thermodynamics"], ["table"], ["question"]],
      mustLabels: ["second-year students", "10 questions", "thermodynamics", "a table"],
      notes: "Reveal the board: shortest valid prompts win. Show the winner in the tokenizer lab. Then point out that the winner also kept the context.", min: 6 },
    { id: "c-rules", type: "teach", layout: "cards", title: "Five ways to spend fewer tokens",
      cards: [["1", "Context once", "Save it in an assistant or a prompt library"], ["2", "Ask for length and format", "Stop paying for what you will delete"], ["3", "New chat, new task", "Do not drag old history along"], ["4", "Paste what matters", "One unit, not the whole book"], ["5", "Fix, do not retry", "Change the prompt, not the dice roll"]], min: 3 },
    { id: "c-q", type: "quiz", title: "Which saves the most in the long run?", options: ["Shorter replies only", "A clear first prompt that avoids five retries", "Never saying thank you", "Using the biggest model"], correct: 1,
      why: "Five retries means six full passes. A good first prompt removes them all.", min: 1 }
  ] },

  { id: "BR1", title: "Break", dur: 10, slides: [
    { id: "br1", type: "break", title: "Break", sub: "Back in 10 minutes. Stretch, water, and try one more prompt.", mins: 10, min: 10 }
  ] },

  { id: "D", title: "Why AI fails you", dur: 45, slides: [
    { id: "d-bg1", type: "teach", layout: "hero", title: "Game: The Broken GPT", sub: "I am GPT, but slightly broken",
      points: ["I answer exactly what you ask, nothing more", "I will not assume, fill gaps or be helpful beyond your words", "Ask me anything a teacher would ask AI"],
      notes: "Play it straight. Example replies: Explain time management: Time management is the practice of planning how to divide your time. Help me write my assignment: Hello. I am ready to help you write your assignment.", min: 2 },
    { id: "d-ask1", type: "qa", title: "Ask Broken GPT", sub: "Type a question the way you normally would. Upvote ones you want answered.",
      notes: "Answer the top voted ones literally. Not what they meant, only what they said. Let the room groan.", min: 8 },
    { id: "d-notice", type: "wall", title: "What did you notice about my answers?", max: 2, min: 3 },
    { id: "d-ask2", type: "qa", title: "Now fix your prompt and ask again", sub: "Add who you are, what you need, the situation and the format.",
      notes: "Answer the best specific prompts genuinely well. This is the moment it clicks.", min: 6 },
    { id: "d-guess", type: "teach", title: "Every vague word is a guess", points: ["Real GPT fills your gaps by guessing", "Its guesses fit an average user, not you", "Fewer guesses means fewer retries and fewer tokens"], min: 2 },
    { id: "d-modes", type: "teach", layout: "cards", cols: 4, title: "Eight ways AI lets you down",
      cards: [["1", "Thin context", "Gaps are filled with guesses"], ["2", "Made-up facts", "Fluent text, invented details"], ["3", "Weak arithmetic", "It predicts digits, it does not calculate"], ["4", "Old knowledge", "A cut-off date and no live lookup"], ["5", "Agrees too much", "Leans towards what you seem to want"], ["6", "Forgets in long chats", "Early details fade"], ["7", "Ambiguous task", "It silently picks one meaning"], ["8", "Format drift", "Length and layout wander"]], min: 3 },
    { id: "d-class", type: "classify", title: "Good at, or be careful?", sub: "Tap one for each. Submit when all are answered.", labels: ["Good at", "Be careful"],
      items: [
        { t: "Rewriting my rough notes as a handout", a: 0, why: "Rewriting and restructuring are strengths." },
        { t: "The exact date of a recent regulation change", a: 1, why: "Recent facts need an official source." },
        { t: "Ten practice questions from my unit text", a: 0, why: "Great, as long as you check the answers." },
        { t: "Calculating an average from a pasted table", a: 1, why: "Arithmetic and table reading can slip. Recalculate." },
        { t: "A reference with author, year and journal", a: 1, why: "References can be invented. Search the exact title." },
        { t: "Explaining one concept to weak and strong learners", a: 0, why: "Multi-level explanation is a strength." }
      ], min: 3 },
    { id: "d-q1", type: "quiz", title: "AI gives a reference: Sharma et al., 2021, Journal of X. First step?", options: ["Cite it", "Search the exact title and open the paper", "Ask the AI if it is real", "Cite it without the year"], correct: 1, why: "Asking the AI to confirm itself proves nothing. Find the real paper.", min: 1 },
    { id: "d-q2", type: "quiz", title: "You paste ten numbers and ask for the average. The answer looks neat. Now what?", options: ["Trust it", "Recalculate it yourself or ask for working and check it", "Ask if it is sure", "Ask again until two answers match"], correct: 1, why: "Models predict digits. Always recompute numbers that matter.", min: 1 },
    { id: "d-q3", type: "quiz", title: "You write: I think the answer is 42, right? and AI agrees. Better move?", options: ["Ask it to agree again", "Ask it to argue against your answer first", "Add please", "Say you are sure"], correct: 1, why: "Models lean toward agreement. Ask for the strongest case against you.", min: 1 },
    { id: "d-trap", type: "task", mins: 6, title: "Live trap: references", steps: ["Ask your AI for three journal references on a topic from your subject", "Search each exact title in Google Scholar or the journal site", "Count how many are real and say what you found"], min: 6 },
    { id: "d-trapres", type: "poll", title: "How many of the three references were real?", options: ["0", "1", "2", "3"], notes: "Expect at least one wrong. Then connect: fluent does not mean true.", min: 2 },
    { id: "d-loop", type: "teach", layout: "compare", title: "The retry loop and what it costs",
      head: ["Vague first prompt", "Clear first prompt"], rows: [["Generic answer", "Usable answer"], ["Correction 1, correction 2, correction 3", "One small refinement"], ["History resent each time", "Short chat, fewer tokens"]], min: 2 },
    { id: "d-wall", type: "wall", title: "A time AI failed you, and what you did", max: 1, min: 3 }
  ] },

  { id: "E", title: "A framework that holds: RCTF", dur: 45, slides: [
    { id: "e-fix", type: "teach", layout: "hero", title: "From guesses to structure", sub: "A framework includes what the model cannot guess",
      points: ["Many exist: RTF, CO-STAR, RCTF and more", "We use RCTF: four slots, easy to remember", "Same structure, different content every time"], min: 2 },
    { id: "e-rctf", type: "teach", layout: "cards", steps: 4, title: "The RCTF formula",
      cards: [["R", "Role", "You are an experienced examiner in [subject]"], ["C", "Context", "I teach second-year students. Here is the syllabus unit: [paste]"], ["T", "Task", "Create 10 questions at Apply and Analyse level"], ["F", "Format", "A table: question, level, CO, marks, answer. Under 400 words"]],
      notes: "Reveal one card at a time. Context is the biggest upgrade, then Format.", min: 3 },
    { id: "e-ex", type: "teach", layout: "compare", title: "Same task, two prompts", head: ["Weak", "RCTF"],
      rows: [["Write questions on my unit.", "You are an experienced examiner in [subject]. I teach second-year students. Here is the syllabus unit: [paste]. Create 10 questions at Apply and Analyse level. Give a table with question, level, CO, marks and answer, under 400 words."]], min: 2 },
    { id: "e-slots", type: "classify", title: "Which RCTF slot is it?", sub: "Tap one for each. Submit when all are answered.", labels: ["Role", "Context", "Task", "Format"],
      items: [
        { t: "Act as an experienced examiner", a: 0, why: "Who the AI should be." },
        { t: "Second-year mechanical students, Unit 3 pasted below", a: 1, why: "Background the AI cannot guess." },
        { t: "Create 10 questions at Apply level", a: 2, why: "The job to do." },
        { t: "Present as a table, under 400 words", a: 3, why: "The shape of the output." },
        { t: "Use only the syllabus unit I pasted", a: 1, why: "Context that limits the source." },
        { t: "Give an answer key at the end", a: 3, why: "Output structure." }
      ], min: 3 },
    { id: "e-rewrite", type: "prompt", tag: "after", title: "Rewrite your prompt using RCTF", sub: "The same task as before. Add Role, Context, Task and Format and your own material.",
      notes: "Compare the average before and after. Run one participant prompt live and show the output.", min: 6 },
    { id: "e-consist", type: "task", mins: 8, title: "Consistency test", steps: ["Open a NEW chat. Paste your first weak prompt. Run it three times", "Note how different the three answers are", "Now run your RCTF prompt three times and compare"], min: 8 },
    { id: "e-consistw", type: "wall", title: "What changed between the weak and the RCTF outputs?", max: 1, min: 3 },
    { id: "e-extras", type: "teach", layout: "cards", title: "Make it reliable: four add-ons",
      cards: [["E", "Example", "Paste one sample you like and say: match this"], ["C", "Constraints", "Length, tone and what to avoid"], ["A", "Assumptions", "Ask it to list its assumptions first"], ["I", "Iterate", "Use a follow-up, not a new prompt"]], min: 3 },
    { id: "e-follow", type: "teach", layout: "cards", cols: 4, title: "Eight follow-ups. Use one after every answer.",
      cards: [["1", "Go deeper on...", ""], ["2", "Give a specific example", ""], ["3", "Show me where this fails", ""], ["4", "Critique what you wrote", ""], ["5", "Make it shorter", ""], ["6", "Change the tone", ""], ["7", "Summarise our chat", ""], ["8", "What should I have asked?", ""]],
      notes: "Demo number 8 live. It is the most powerful.", min: 3 },
    { id: "e-q1", type: "quiz", title: "You asked for a lesson plan and the AI ignored your syllabus. Best fix?", options: ["Ask again, louder", "Paste the unit and COs as context", "Switch to another tool", "Add the word please"], correct: 1, why: "The model cannot know your syllabus. Give it the material.", min: 1 },
    { id: "e-q2", type: "quiz", title: "Which follow-up exposes gaps in your own questioning?", options: ["Make it shorter", "Critique what you wrote", "What should I have asked that I did not?", "Go deeper"], correct: 2, why: "It turns the model on your own thinking, not just its answer.", min: 1 },
    { id: "e-board", type: "board", title: "Leaderboard so far", sub: "Points from quizzes, sorting games and the token diet", min: 1 }
  ] },

  { id: "LU", title: "Lunch", dur: 30, slides: [
    { id: "lunch", type: "break", title: "Lunch", sub: "Back in 30 minutes. Try one RCTF prompt on a real task while you eat.", mins: 30, min: 30 }
  ] },

  { id: "F", title: "Build your own system", dur: 45, slides: [
    { id: "f-cards", type: "teach", layout: "cards", title: "Six teaching workflows",
      cards: [["1", "Lesson plan", "Aligned to your outcomes"], ["2", "Question bank", "By Bloom level and CO"], ["3", "Rubric and feedback", "You decide the marks"], ["4", "Case study", "Local, not invented facts"], ["5", "Three levels", "One concept, three learners"], ["6", "Mock viva", "A practice partner for students"]], min: 2 },
    { id: "f-pick", type: "poll", title: "Which workflow would save you the most time?", options: ["Lesson plan", "Question bank", "Rubric and feedback", "Case study", "Three levels", "Mock viva"], min: 1 },
    { id: "f-do1", type: "task", mins: 10, title: "Build one now", steps: ["Open the Me tab and pick a prompt from the library", "Fill the brackets with YOUR subject and paste your unit", "Run it in your AI tool", "Read it critically and ask one follow-up"], min: 10 },
    { id: "f-wall", type: "wall", title: "What did you change after reading the output?", sub: "One line. This is the skill.", max: 1, min: 3 },
    { id: "f-lib", type: "teach", title: "Save it: your prompt library", points: ["Keep your best prompts in one document or notes app", "Swap subject details for [brackets] so you can reuse them", "Name them by task: question bank, rubric, case study"], min: 2 },
    { id: "f-inout", type: "teach", layout: "compare", title: "Subject assistant: what goes in, what stays out", head: ["Put in", "Keep out"],
      rows: [["Syllabus and course outcomes", "Student names, roll numbers, marks lists"], ["Your unit notes and slides", "Unpublished or confidential files"], ["Your rubrics and question formats", "Passwords and personal IDs"]], min: 3 },
    { id: "f-template", type: "teach", layout: "box", title: "Subject assistant instructions", text: "ASSISTANT", min: 3 },
    { id: "f-do2", type: "task", mins: 15, title: "Build your subject assistant", steps: ["Create a new assistant (Custom GPT, Project or Gem) and name it for one course", "Paste the instructions from the previous slide", "Upload the syllabus and two of your own documents", "Test it: a 60-minute lesson plan for Unit 2"], min: 15 },
    { id: "f-check", type: "poll", title: "Did your assistant follow your syllabus?", options: ["Yes, fully", "Mostly", "Not really", "I did not finish"], min: 1 },
    { id: "f-q", type: "quiz", title: "Which of these goes into a subject assistant?", options: ["Class list with marks", "Syllabus, outcomes and your own notes", "Student phone numbers", "Question paper before the exam"], correct: 1, why: "Your own material helps. Identifiable or sensitive data stays out.", min: 1 }
  ] },

  { id: "BR2", title: "Break", dur: 10, slides: [
    { id: "br2", type: "break", title: "Break", sub: "Back in 10 minutes.", mins: 10, min: 10 }
  ] },

  { id: "G", title: "Accreditation and admin", dur: 30, slides: [
    { id: "g-rule", type: "teach", layout: "compare", title: "The golden rule for documentation", head: ["You supply", "The model supplies"],
      rows: [["Facts, figures and evidence", "Structure and headings"], ["Dates and names", "Formal wording and tone"], ["The decision on what is true", "Consistency and a first draft"]], min: 2 },
    { id: "g-who", type: "classify", title: "Who supplies it?", sub: "Tap one for each.", labels: ["I supply", "AI supplies"],
      items: [
        { t: "Pass percentage by subject", a: 0, why: "Numbers come from your records." },
        { t: "Formal wording of a narrative", a: 1, why: "Language is the model's job." },
        { t: "Evidence file references", a: 0, why: "Only you know where the evidence is." },
        { t: "Table layout and headings", a: 1, why: "Structure is a great task for AI." },
        { t: "Dates of meetings held", a: 0, why: "Dates must match the minutes." }
      ], min: 3 },
    { id: "g-spot", type: "classify", title: "Spot the unsupported claim", sub: "Your records show: 3 workshops, 1 industry visit. AI wrote this narrative.", labels: ["Backed by records", "Needs evidence"],
      items: [
        { t: "The department held three workshops this year.", a: 0, why: "Matches your records." },
        { t: "These workshops raised student outcomes by 25 percent.", a: 1, why: "No record of that figure. The model invented the claim." },
        { t: "One industry visit was organised.", a: 0, why: "Matches your records." },
        { t: "The department won a state award for innovation.", a: 1, why: "Nothing in your records. Remove it or find evidence." }
      ], min: 3 },
    { id: "g-do", type: "task", mins: 10, title: "Draft a criterion narrative", steps: ["Open the accreditation prompt in the Me tab library", "Paste your rough points for any criterion", "Run it, then check each sentence against your records", "Mark anything you cannot prove"], min: 10 },
    { id: "g-q", type: "quiz", title: "Which is safest to paste into a public AI tool?", options: ["Student names with marks", "Class average and pass percentage by subject", "Roll numbers with attendance", "A student's medical letter"], correct: 1, why: "Aggregated, anonymised data carries the least risk.", min: 1 },
    { id: "g-wall", type: "wall", title: "Which document would you hand to AI first?", sub: "NAAC, NBA, minutes, circulars, anything.", max: 2, min: 3 }
  ] },

  { id: "H", title: "Research with NotebookLM", dur: 15, slides: [
    { id: "h-two", type: "teach", layout: "compare", title: "Two tools, two jobs", head: ["NotebookLM", "General LLM"],
      rows: [["Questions about papers you uploaded", "Drafting and improving language"], ["Comparing papers, finding gaps", "Brainstorming and structuring"], ["Answers cite your sources", "You verify the facts yourself"]], min: 2 },
    { id: "h-class", type: "classify", title: "Which tool for which job?", labels: ["NotebookLM", "General LLM", "Search engine"],
      items: [
        { t: "Where do my five papers disagree?", a: 0, why: "A question about your uploaded sources." },
        { t: "Polish the grammar of my paragraph", a: 1, why: "Language work." },
        { t: "What is the latest notice from the regulator?", a: 2, why: "Current facts need an official source." },
        { t: "Explain regression to first-years", a: 1, why: "Explaining a concept." },
        { t: "Which paper uses the most different method?", a: 0, why: "A source-structure question." }
      ], min: 3 },
    { id: "h-prompts", type: "teach", layout: "compare", title: "Ask comparative questions, not topic names", head: ["Weak", "Strong"],
      rows: [["Tell me about [topic]", "What is the most debated finding across these papers, and where do they differ?"]], min: 2 },
    { id: "h-q", type: "quiz", title: "NotebookLM says improved by 40% in all classes. The source says two sections of one college. What now?", options: ["Use it as written", "Fix the claim to match the source", "Delete the citation", "Trust it, it is grounded"], correct: 1, why: "Click the citation, read the source sentence, and correct any overstatement.", min: 2 },
    { id: "h-wall", type: "wall", title: "A topic you would load into NotebookLM this month", max: 2, min: 3 }
  ] },

  { id: "I", title: "Trust and responsible use", dur: 15, slides: [
    { id: "i-habit", type: "teach", layout: "cards", steps: 4, title: "The 4-step verification habit",
      cards: [["1", "Facts", "Check against a textbook or official page"], ["2", "Numbers", "Recalculate them"], ["3", "References", "Search the exact title, open the paper"], ["4", "Fit", "Syllabus, students, institution format"]], min: 2 },
    { id: "i-paste", type: "classify", title: "Safe to paste, or never?", labels: ["OK to paste", "Never paste"],
      items: [
        { t: "My own lecture slides", a: 0, why: "Your own material is fine." },
        { t: "Student names with marks", a: 1, why: "Identifiable student data stays out of public tools." },
        { t: "An anonymised class average", a: 0, why: "Aggregated and anonymised." },
        { t: "Unpublished research data", a: 1, why: "Confidential. Check policy and agreements first." },
        { t: "A published journal paper", a: 0, why: "Public material." },
        { t: "A question paper before the exam", a: 1, why: "Leak risk." }
      ], min: 3 },
    { id: "i-fourq", type: "teach", layout: "compare", title: "Before you paste: four questions", head: ["Ask yourself", "If the answer is"],
      rows: SAFETY_ROWS_PLACEHOLDER(), min: 2 },
    { id: "i-disclose", type: "teach", title: "Disclose, and check current rules", points: ["AI use: [tool, date] was used for [purpose] in [sections]. I reviewed and edited all output and take responsibility.", "UGC, AICTE, your university and your journals may each have AI guidance. Read the latest official version.", "State what AI use is allowed in each assignment."], min: 2 },
    { id: "i-qa", type: "qa", title: "Parking lot: ask anything", sub: "Type a question. Upvote the ones you want answered.", min: 4 }
  ] },

  { id: "J", title: "Close", dur: 10, slides: [
    { id: "j-board", type: "board", title: "Leaderboard", sub: "Points from quizzes, sorting games and the token diet", min: 1 },
    { id: "j-conf1", type: "scale", tag: "post", compare: "a-conf0", n: 5, title: "How well do you understand what happens inside ChatGPT now?", lo: "Not at all", hi: "Very well", min: 1 },
    { id: "j-words", type: "words", title: "One word for today", sub: "Up to three words", max: 3, min: 1 },
    { id: "j-pledge", type: "wall", pledge: true, title: "The one task I will rebuild with RCTF this week", sub: "This goes into your action plan.", max: 1, min: 3 },
    { id: "j-plan", type: "teach", title: "Your next 90 days", points: ["Day 7: use one workflow on real work", "Day 30: run follow-up number 8 on a recent task and count your retries", "Day 90: share your three best prompts with a colleague", "Everything from today is in the Me tab"], feedback: true, min: 1 },
    { id: "j-end", type: "end", title: "Thank you", sub: "Your summary is in the Me tab.", min: 1 }
  ] }
];

/* ---------- reference material for the Me tab ---------- */
const SAFETY = [
  { q: "Is the material confidential, unpublished, under an agreement, or does it identify a person?", yes: "Do not use a public AI tool.", no: null },
  { q: "Does consent, ethics approval or your institution's policy allow third-party AI tools for this?", yes: null, no: "Stop and check before you continue." },
  { q: "Can the task work with sample, synthetic or anonymised data?", yes: "Use that instead.", no: null },
  { q: "Have you removed names, roll numbers, contacts and indirect identifiers?", yes: null, no: "Redact first, then continue." }
];
function SAFETY_ROWS_PLACEHOLDER() { return []; }

const ASSISTANT_TEMPLATE = "You are a teaching assistant for [course name], taught to [programme, semester] in an Indian degree college. Always use the uploaded syllabus and course outcomes. When you create questions, tag each with Bloom level and CO. Use simple English and examples relevant to Indian students. If the uploaded material does not contain the answer, say so instead of guessing. Never invent references. Ask me one clarifying question if my request is unclear. Default format: tables for plans and questions, short paragraphs otherwise.";

const FOLLOWUPS = ["Go deeper on [point]", "Give a specific example from [my subject]", "Show me where this fails or does not apply", "Critique what you just wrote", "Make it shorter and simpler", "Change the tone to [tone]", "Summarise our chat in 5 bullets", "What should I have asked that I did not?"];

const VERIFY = ["Facts checked against a textbook, paper or official page", "Numbers recalculated by me", "Every reference found by searching the exact title, and the claim confirmed in the paper", "Output fits my syllabus, my students and my institution's format", "No identifiable student data or confidential material was pasted", "I edited it so it sounds like me, and I can explain every sentence", "I noted AI help where my institution or journal requires it"];

const PROMPTS = [
  { id: "p1", cat: "Teaching", title: "Lesson plan", text: "You are an experienced [subject] teacher. I teach [programme, semester] students. Here is the syllabus unit and course outcomes: [paste]. Create a [60]-minute lesson plan with a hook, 3 teaching segments with timings, one active-learning task and a 5-minute exit check. Present it as a table. Align each segment to a course outcome." },
  { id: "p2", cat: "Assessment", title: "Question bank by Bloom level", text: "You are an experienced examiner in [subject]. I teach [programme, semester]. Use only this unit: [paste]. Create [10] questions at Apply and Analyse level. Give a table with question, Bloom level, CO, marks and a short answer key. Under 400 words." },
  { id: "p3", cat: "Assessment", title: "Rubric", text: "You are an assessment designer. The assignment is: [describe]. Students are [programme, semester]. Create a rubric with 4 criteria, 4 performance levels and marks out of [20]. Present it as a table. Use plain language students can understand." },
  { id: "p4", cat: "Assessment", title: "Feedback comments", text: "You are a supportive teacher. Here is the rubric: [paste]. Here is a student's answer with my marks per criterion: [paste, no names]. Write feedback of 4 sentences: one strength, one gap, one next step and one encouraging close." },
  { id: "p5", cat: "Teaching", title: "Local case study", text: "You are a case-study writer for [subject]. Create a short case set in [city or local industry] for [programme, semester] students on [concept]. Do not invent statistics. End with 3 discussion questions and mark facts I must verify." },
  { id: "p6", cat: "Teaching", title: "One concept, three levels", text: "Explain [concept] three times: for a student who is struggling, an average student, and a strong student. Use one real-life example each. Keep each explanation under 120 words. Then give one check question per level." },
  { id: "p7", cat: "Teaching", title: "Mock viva partner", text: "Act as a viva examiner in [subject]. Ask me one question at a time on [topic], starting easy and getting harder. After each answer, give one line of feedback and then the next question. Stop after 8 questions and summarise my strengths and gaps." },
  { id: "p8", cat: "Teaching", title: "Redesign an assignment", text: "Here is my assignment: [paste]. Make it harder for AI to finish alone by adding local context, a personal reflection and a justified choice. Keep the learning outcomes the same. Show the old and new versions in a table." },
  { id: "p9", cat: "Admin", title: "Circular or notice", text: "Draft a formal college notice. Purpose: [purpose]. Audience: [students or staff]. Date, time and venue: [details]. Use a polite, formal tone. Under 120 words. Leave [brackets] for anything I have not given." },
  { id: "p10", cat: "Admin", title: "Minutes of a meeting", text: "Turn these rough notes into formal minutes with the headings: attendees, agenda, discussion, decisions, action items with owner and date. Use only what is in the notes and write [missing] where something is not stated. Notes: [paste]." },
  { id: "p11", cat: "Accreditation", title: "Criterion narrative", text: "You are an accreditation documentation writer. Turn these rough points into a formal narrative for criterion [number]: [paste your facts and figures]. Use only the facts I give. Mark any sentence that needs evidence with [evidence needed]. Do not add statistics." },
  { id: "p12", cat: "Accreditation", title: "Evidence checklist", text: "For criterion [number] of [NAAC or NBA], list the documents and evidence a department typically keeps. Present as a table with document, who owns it and where it is usually filed. I will verify against the latest official manual." },
  { id: "p13", cat: "Research", title: "Compare papers (NotebookLM)", text: "Across these sources, what is the most debated finding, and where do the authors differ? List the methods used by each paper and point out the one that is most different. Cite the source for every claim." },
  { id: "p14", cat: "Research", title: "Find the gap", text: "Based only on the uploaded papers, list 5 research gaps. For each gap, give the evidence from the papers and one possible research question. Say clearly if the sources do not support a gap." },
  { id: "p15", cat: "Admin", title: "Email to students", text: "Write a short, warm email to [programme, semester] students about [topic]. Include what they must do, by when, and where to ask doubts. Under 120 words. Tone: clear and encouraging." },
  { id: "p16", cat: "Teaching", title: "Quiz with explanations", text: "Create [5] multiple-choice questions on [topic] for [programme, semester]. Each needs 4 options, one correct answer and a one-line explanation of why the other options are wrong. Use common student misconceptions as the wrong options." }
];

const GLOSSARY = [
  ["Token", "A chunk of text GPT works with: a word, part of a word, a space or a symbol"],
  ["Embedding", "The list of numbers that places a token on the map of meaning"],
  ["Context", "Everything GPT can see for this answer: your prompt, the chat so far, uploaded files"],
  ["Context window", "The most tokens a model can hold at once"],
  ["Prompt", "The instruction and material you give the model"],
  ["Temperature", "A setting that controls how adventurous the next-token choice is"],
  ["Hallucination", "Fluent output that is false or invented"],
  ["RCTF", "Role, Context, Task, Format"],
  ["Subject assistant", "A saved assistant with your syllabus and rules, one per course"],
  ["Grounded", "Answers tied to sources you provided, with citations you can check"]
];

const CHEAT = [
  ["How GPT works", "Tokenise, map meaning, read context, predict the next token, repeat"],
  ["Tokens", "Prompt plus answer plus history. New task, new chat"],
  ["Why it fails", "Thin context, made-up facts, weak arithmetic, old knowledge, agrees too much"],
  ["RCTF", "Role, Context, Task, Format. Context is the biggest upgrade"],
  ["Make it reliable", "Example, constraints, assumptions, follow-ups"],
  ["Systems", "A prompt library plus one subject assistant per course"],
  ["Accreditation", "You supply evidence, the model supplies wording"],
  ["Research", "NotebookLM for sources, an LLM for drafting. Click every citation"],
  ["Verify", "Facts, numbers, references, fit"],
  ["Data", "No identifiable student data or confidential material in public tools"]
];

/* fill the safety slide from SAFETY, then compute each slide's planned start minute */
(function () {
  BLOCKS.forEach((b) => b.slides.forEach((s) => {
    if (s.id === "i-fourq") s.rows = SAFETY.map((x) => [x.q, x.yes ? "Yes: " + x.yes.charAt(0).toLowerCase() + x.yes.slice(1) : "No: " + x.no.charAt(0).toLowerCase() + x.no.slice(1)]);
  }));
  let t = 0;
  BLOCKS.forEach((b) => {
    const sum = b.slides.reduce((a, s) => a + (s.min || 1), 0);
    const k = b.dur / sum; let acc = 0;
    b.start = t;
    b.slides.forEach((s) => { s.pStart = Math.round(t + acc * k); acc += (s.min || 1); s.block = b.id; });
    t += b.dur;
  });
  BLOCKS.total = t;
})();
