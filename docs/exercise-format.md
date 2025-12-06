# Exercise Structure & Format
## Core Exercise Anatomy
Every exercise follows this structure:
### 1. **Context/Scenario** (15 seconds)
- Brief setup that grounds the exercise
- Real-world or hypothetical situation
- Provides necessary information without overload
**Example formats:**
- Story-based: "Sarah is choosing between three job offers..."
- Data-based: "Here's a chart showing company growth over 5 years..."
- Statement-based: "A colleague claims that remote work decreases productivity..."
### 2. **Challenge/Task** (90 seconds)
- The actual exercise interaction
- Format varies by skill module (see below)
- Timed to maintain micro-learning promise
### 3. **Feedback & Explanation** (15 seconds)
- Immediate results
- Why answer is correct/incorrect
- Key learning point reinforced
- Score displayed
---
## Exercise Formats by Skill Module
### **Module 1: Hypothesis Generation**
**Objective:** Train ability to generate multiple plausible explanations/possibilities
**Format - Divergent Thinking:**
- Scenario presented with incomplete information
- User must generate 3-5 possible hypotheses
- Text input or selection from expanded options
**Example:**
```
Context: "Sales dropped 30% in Q3 in the Northeast region only."
Task: Generate 3 possible hypotheses for why this happened.
User inputs:
1. ___________________
2. ___________________
3. ___________________
Scoring:
- Plausibility (are these realistic?)
- Diversity (do they cover different categories: market, internal, external?)
- Specificity (vague vs concrete)
```
**Extended Mode (Premium):**
- Must generate 7 hypotheses
- Additional constraint: Must include at least one from each category (market-based, operations-based, external factors)
- Requires ranking hypotheses by likelihood
---
### **Module 2: Scenario Speculation**
**Objective:** Train ability to explore "what if" consequences and second-order effects
**Format - Branching Consequences:**
- Initial scenario given
- User explores potential outcomes
- May include probability estimation
**Example:**
```
Context: "Your company is considering a 4-day work week."
Task: What are 3 likely consequences (positive or negative)?
User selects or generates:
1. First-order effect: ___________________
2. Second-order effect: ___________________
3. Unexpected outcome: ___________________
Scoring:
- Consideration of multiple stakeholders
- Depth (first-order vs second-order thinking)
- Balance (seeing both positive and negative)
```
**Extended Mode (Premium):**
- Must map full decision tree (if X, then Y, then Z)
- Include timeline considerations (immediate vs 6-month vs 1-year effects)
- Probability weighting for each outcome
---
### **Module 3: Bias Recognition**
**Objective:** Train ability to identify cognitive biases in reasoning
**Format - Bias Identification:**
- Statement, argument, or decision presented
- User identifies which bias(es) are present
- Multiple choice or tagging system
**Example:**
```
Context: "A manager says: 'I hired three developers from Stanford and they were all excellent, so I only interview Stanford graduates now.'"
Task: Which bias is most clearly demonstrated?
Options:
A) Confirmation bias
B) Availability heuristic
C) Anchoring bias
D) Small sample bias
Correct: D
Explanation: The manager is drawing broad conclusions from only three data points (small sample), though availability heuristic also plays a role since these recent experiences are most mentally accessible.
```
**Variations:**
- **Spot the bias:** Given scenario, identify if bias present (Yes/No) and name it
- **Multiple biases:** Real-world scenario with 2-3 biases interacting
- **Debiasing:** Given biased reasoning, suggest how to correct it
**Extended Mode (Premium):**
- Scenario contains 3-4 interacting biases
- Must explain HOW each bias is manifesting
- Suggest specific debiasing strategy for each
---
### **Module 4: Argument Evaluation**
**Objective:** Train critical thinking about reasoning quality
**Format - Argument Analysis:**
- Argument presented with premises and conclusion
- User evaluates logical validity, evidence quality, hidden assumptions
**Example:**
```
Context: "Studies show that countries with higher chocolate consumption have more Nobel Prize winners. Therefore, eating chocolate makes you smarter."
Task: Evaluate this argument. Select all that apply:
☐ The conclusion follows logically from the premise
☐ There's a correlation/causation confusion
☐ There's a hidden assumption
☐ The evidence is insufficient
☐ There's a confounding variable likely present
Correct: Correlation/causation confusion, hidden assumption (chocolate causes intelligence), confounding variable (wealth enables both chocolate access and education)
Scoring:
- Identification of logical fallacies
- Recognition of evidence quality issues
- Spotting hidden assumptions
```
**Variations:**
- **Strengthen/Weaken:** Given argument, select what would strengthen or weaken it
- **Missing premise:** Identify what assumption must be true for conclusion to follow
- **Comparative strength:** Rank 3 arguments by strength
**Extended Mode (Premium):**
- Longer argument with multiple steps
- Must map full logical structure
- Identify BEST counterargument
- Suggest what evidence would be needed to support conclusion
---
### **Module 5: Decision Frameworks**
**Objective:** Train systematic decision-making approaches
**Format - Framework Application:**
- Decision scenario presented
- User applies specific framework (cost-benefit, decision matrix, expected value, etc.)
- May involve calculation or structured comparison
**Example:**
```
Context: "You have $10,000 to invest. Option A: Safe bond (guaranteed 3% return). Option B: Startup equity (50% chance of 30% return, 50% chance of total loss)."
Task: Calculate expected value of each option and decide.
Option A Expected Value: $______
Option B Expected Value: $______
Your choice: ______
Reasoning: ______
Correct calculation:
A: $10,000 × 1.03 = $10,300 (expected value: $300 gain)
B: (0.5 × $13,000) + (0.5 × $0) = $6,500 (expected value: -$3,500 loss)
Optimal choice: A (higher expected value, less risk)
```
**Framework types rotated:**
- Expected value calculations
- Decision matrices (weight criteria)
- Opportunity cost analysis
- Risk-reward assessment
- Pros/cons with weighted importance
- Time-value considerations
**Extended Mode (Premium):**
- Multiple decision frameworks applied to same scenario
- Compare which framework is most appropriate and why
- Real-world constraints added (time pressure, incomplete information)
- Must justify framework choice
---
### **Module 6: Execution Under Uncertainty**
**Objective:** Train ability to make decisions despite incomplete information and overcome paralysis
**Format - Timed Decision Under Constraints:**
- Scenario with deliberately incomplete information
- Strict time limit (creates pressure)
- User must decide and commit despite uncertainty
**Example:**
```
Context: "You're a product manager. A critical bug was found 2 hours before launch. You have incomplete info:
- Severity: Unknown (reports vary)
- Fix time: Estimated 3-6 hours
- Customer impact: Possibly high
- Competitor launching similar product tomorrow
You have 30 seconds to decide: Launch or Delay?"
Task: Make a decision and provide 1-sentence justification.
Decision: [Launch / Delay]
Justification: ___________________
Scoring rubric:
- Made a definitive choice (no hedging)
- Justification acknowledges uncertainty
- Considered key tradeoffs
- Reasoning is coherent under pressure
Note: Both answers can be "correct" - scoring based on reasoning quality, not the choice itself
```
**Variations:**
- **Escalating time pressure:** Same scenario, three attempts with decreasing time limits
- **Information auction:** User can "buy" additional information but it costs time/resources
- **Commit and pivot:** Make decision, receive new info, decide whether to pivot
**Extended Mode (Premium):**
- Multi-stage decisions (initial choice, then 2-3 follow-up decisions)
- More complex scenarios with 5-6 variables
- Must articulate "decision trigger points" (what info would make you change course)
- Post-decision analysis: Given outcome, evaluate decision quality vs decision outcome
---
## Integration Exercise Format (Weekly)
**Structure:** Full pipeline combining 3-4 skill modules
**Time:** 3-4 minutes (slightly longer than daily)
**Example Integration Exercise:**
```
SCENARIO: "Your startup has 6 months runway. You're considering pivoting to a new market."
PHASE 1 - Generation (60 seconds):
Generate 3 possible pivot directions.
[User inputs]
PHASE 2 - Analysis (90 seconds):
For each option you generated:
- Identify one potential bias in your thinking
- Evaluate the strength of your assumptions
[User analyzes their own options]
PHASE 3 - Framework (60 seconds):
Apply decision matrix:
- Rank each pivot by: Market size, Team capability, Time to revenue
- Weight the criteria
[User creates matrix]
PHASE 4 - Execution (30 seconds):
Choose one pivot direction and commit.
Justify in one sentence despite incomplete information.
[User decides]
SCORING:
- Quality of generated options (diversity, feasibility)
- Self-awareness of biases
- Appropriate framework application
- Decisiveness despite uncertainty
- Coherent end-to-end reasoning
```
---
## Scoring System
### Per Exercise Scoring (0-100%)
**Automatic Scoring (70% of score):**
- Correctness of answer(s)
- Completion within time limit
- Following format requirements
**Quality Scoring (30% of score):**
- Depth of reasoning (for text inputs, AI evaluates)
- Consideration of multiple perspectives
- Specificity vs vagueness
- Novel thinking (for generation exercises)
### Score Interpretation:
- **90-100%:** Mastery level
- **75-89%:** Strong competency
- **60-74%:** Developing skill
- **Below 60%:** Needs focused practice
### Progress Tracking:
- **Per exercise:** Individual score stored, highest score displayed
- **Per skill module:** Rolling average of last 10 exercises
- **Overall:** Weighted average across all modules based on recent activity
---
## Feedback Mechanisms
### Immediate Feedback (After Each Exercise):
**Correct Response:**
```
✓ Excellent! [Score: 92%]
Key Insight: You correctly identified the small sample bias and recognized that correlation doesn't imply causation. Your reasoning showed awareness of confounding variables.
Next: This skill combines well with Argument Evaluation - try one?
```
**Incorrect Response:**
```
Not quite. [Score: 58%]
What to focus on: The key here was recognizing that 3 data points are insufficient for broad conclusions. This is "small sample bias."
Pro tip: When you see phrases like "I've seen X a few times," check the sample size.
Try again? [Repeat Exercise button]
```
**Partial Credit:**
```
Good start! [Score: 74%]
You got: Identified correlation/causation issue ✓
Missed: The confounding variable (wealth enables both chocolate access and education quality)
This concept will appear again - you're building the skill.
```
### Weekly Feedback (Integration Exercise):
```
Integration Score: 81%
Strongest: Execution phase - you made a clear decision under uncertainty (94%)
Growth area: Bias recognition - you missed confirmation bias in your own Option 2 (68%)
Your complete pipeline performance:
Generation: 85%
Analysis: 72%
Frameworks: 88%
Execution: 94%
Keep practicing bias recognition this week.
```
---
## Question Types Summary
| Skill Module | Primary Format | Secondary Format | Scoring Type |
|--------------|----------------|------------------|--------------|
| Hypothesis Generation | Free text input | Multi-select from expanded list | AI + rubric |
| Scenario Speculation | Branching tree | Text input consequences | AI + rubric |
| Bias Recognition | Multiple choice | Tag/identify | Auto |
| Argument Evaluation | Multi-select checklist | Ranking strength | Auto + rubric |
| Decision Frameworks | Calculation + choice | Matrix building | Auto |
| Execution Under Uncertainty | Timed binary/multiple choice | Justification text | Auto + AI |
Chat
🧠
Ponderless
12 sources

Ponderless is a micro-learning platform built to train the complete thinking-to-decision pipeline across six progressive skill modules using two-minute daily exercises. The system architecture features a two-phase implementation, starting with a sophisticated rule-based MVP that transitions into a machine-learning enhanced Phase 2 for Premium subscribers, driven by a daily batch process that calculates recency-weighted scores. To support this adaptive system, the content team must produce a minimum of 372 high-quality, scaffolded exercises for the MVP launch, ensuring diversity and clear learning objectives across ten levels of difficulty. Monetization relies on a three-tier subscription model—Starter, Standard, and Premium—with the higher tiers granting access to advanced features like AI Coach sessions and Extended Mode content. The platform's technical stack is designed for scalability and EU compliance, leveraging modern solutions such as Neon (PostgreSQL) and Hono. This comprehensive system is designed to provide personalized progression and measurable cognitive improvement for users looking to master their ability to move from thought to action.
12 sources
Discuss the mandated time constraints for the three core exercise phases.
Explain the weight and criteria distinctions between Automatic and Quality scoring rubrics.
Compare the primary exercise formats used in Hypothesis Generation and Scenario Speculation.
Studio
Audio Overview
Video Overview
Mind Map
Reports
Flashcards
Quiz
Infographic
Slide Deck
NotebookLM can be inaccurate; please double check its responses. 