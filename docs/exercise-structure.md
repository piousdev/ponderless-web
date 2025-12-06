# Exercise Structure & Format
## Scoring System Architecture
### Starter Plan: Algorithm-Based Scoring (No AI)
**Question Types for Starter:**
1. **Multiple Choice** - Binary or weighted scoring
2. **Multi-Select (Weighted)** - Sum of correct selections with penalties
3. **Slider/Scale Responses** - Compare to expert-defined ranges
4. **Ranking/Ordering** - Kendall Tau distance for partial credit
5. **Binary Decision + Justification Selection** - Decision-reasoning pairing coherence
6. **Confidence Calibration** - Measures metacognition and self-awareness
7. **Hypothesis Generation (Structured)** - Dropdown selections from pre-scored options
### Premium Plan: AI-Enhanced Scoring
**Additional Question Types:**
1. **Free-Text Generation** - AI evaluates plausibility, diversity, specificity
2. **Justification Text** - AI scores reasoning quality and coherence
3. **Extended Mode Complexity** - Multi-stage scenarios with AI feedback at each phase
---
## Difficulty Progression System
### Hybrid Model: Gradual Levels + Milestone Markers
**Structure per Skill Module:**
**Levels 1-10 (Gradual Difficulty)**
- Each of the 6 skill modules has 10 progressive levels
- Difficulty increases incrementally within each level
- Small, manageable steps prevent overwhelm
**Milestone Markers:**
- **Level 3: "Foundation Badge" 🎯** - "You understand the basics"
- **Level 6: "Developing Badge" 📈** - "You're applying skills consistently"
- **Level 9: "Proficient Badge" ⭐** - "You're handling complex scenarios"
- **Level 10: "Mastery Badge" 👑** - "Expert-level performance"
### Exercise Progression Example: Bias Recognition Module
**Levels 1-2: Foundation Building**
- Single obvious bias per exercise
- Simple, clear scenarios
- High-frequency biases (confirmation bias, anchoring)
- **Milestone at Level 3: Foundation Badge unlocked** ✓
**Levels 3-4: Pattern Recognition**
- Multiple bias types introduced
- Clearer real-world contexts
- Mix of obvious and subtle biases
**Levels 5-6: Applied Complexity**
- Subtle biases in professional contexts
- Real-world ambiguity
- Multiple valid interpretations
- **Milestone at Level 6: Developing Badge unlocked** ✓
**Levels 7-8: Expert Discrimination**
- Interacting biases (2-3 simultaneously)
- High-stakes scenarios
- Requires nuanced judgment
**Levels 9-10: Mastery**
- Meta-awareness (recognizing your own biases)
- Expert-level scenarios
- Teaching/explaining why biases occur
- **Milestone at Level 9: Proficient Badge** ✓
- **Milestone at Level 10: Mastery Badge + unlock Advanced Exercises** ✓
---
## Invisible Adaptive Difficulty System
**No visible indicators to users** - adaptation happens silently in the background.
### Performance Tracking (Per Skill Module)
**Metrics Collected:**
- Current Level (1-10)
- Recent Average Score (rolling last 10 exercises)
- Score Trend (improving/stable/declining)
- Average time-to-completion
- Consistency score (standard deviation of scores)
- Repetition patterns (how often user retries)
- Strong/weak question types within module
### Adaptation Algorithm
**High Performance Detected:**
```
IF Recent Average > 85% AND Score Trend = improving:
→ Increase difficulty within current level (harder variants)
→ Accelerate progression to next level
→ Introduce edge cases and complex scenarios earlier
→ When user hits Level 10, unlock "Expert Challenge Exercises"
```
**Steady Performance:**
```
IF Recent Average 60-85% AND Score Trend = stable:
→ Maintain current difficulty
→ Standard progression pace
→ Balanced mix of question types
```
**Struggling Performance:**
```
IF Recent Average < 60% OR Score Trend = declining:
→ Decrease difficulty within current level (easier variants)
→ Slow level progression
→ Increase proportion of foundational exercises
→ Add "reinforcement exercises" targeting specific weak points
→ For Premium: Trigger AI Coach notification
→ For Starter: Suggest Extended Mode upgrade
```
**Repetition Pattern Detection:**
```
IF User repeats same exercise 4+ times in a day:
→ Flag exercise type as "challenging"
→ Reduce frequency of similar exercises temporarily
→ Introduce preparatory exercises first
→ Adjust future exercises to address this weakness
```
### Weekly AI Rebalancing
**Every Sunday (before Integration Exercise):**
- AI analyzes performance across all 6 skill modules
- Identifies weakest skill area
- **Automatically adjusts next week's exercise distribution:**
- Weak area: 40% of exercises
- Medium areas: 35% of exercises
- Strong areas: 25% of exercises
**User sees:**
- Daily featured exercises (no explanation of why this particular skill)
- Seamless personalized learning path
- Natural difficulty progression
**User doesn't see:**
- "Difficulty adjusted" notifications
- Algorithm decisions
- Performance flags or classifications
---
## Learning Style Detection (Invisible for MVP)
**Behavioral Data Collected Silently:**
1. **Visual vs Text Preference**
- Performance difference on diagram-heavy vs text-heavy exercises
- Time spent on visual vs text content
2. **Concrete vs Abstract**
- Scores on real-world scenarios vs theoretical problems
- Preference signals (which exercises user repeats)
3. **Structured vs Open-Ended**
- Performance on framework-based vs creative exercises
- Time-to-completion patterns
4. **Mastery vs Breadth**
- Repetition behavior (perfectionist vs explorer)
- Average score at which user moves on
**MVP: Data collected but no adaptation**
**Post-MVP: Use data to adjust exercise selection and presentation style**
---
## Milestone Rewards System
### What Users Unlock at Each Milestone:
**Level 3: Foundation Badge 🎯**
- Visual badge displayed in profile
- Unlock: "Foundation Challenge" exercise type
- Notification: "Foundation Badge earned! You've mastered the basics of [Skill]"
**Level 6: Developing Badge 📈**
- Visual badge displayed in profile
- Unlock: "Real-World Scenario" exercise type (more complex contexts)
- Unlock: Ability to replay any Level 1-6 exercise with Extended Mode preview (Premium tease)
- Notification: "Developing Badge earned! You're applying [Skill] consistently"
**Level 9: Proficient Badge ⭐**
- Visual badge displayed in profile
- Unlock: "Expert Scenario" exercise type
- Unlock: "Teaching Mode" exercises (explain concepts to others)
- Notification: "Proficient Badge earned! You're handling complex [Skill] scenarios"
**Level 10: Mastery Badge 👑**
- Premium visual badge with animation
- Unlock: "Mastery Challenge Exercises" (hardest available)
- Unlock: Ability to create custom practice sets from this module
- Certificate of Mastery (downloadable/shareable)
- Notification: "Mastery Badge earned! You've achieved expert-level [Skill]"
### Cross-Module Achievements:
**When user reaches Level 10 in ALL 6 modules:**
- **"Complete Thinker" Master Badge** 🏆
- Unlock: "Grand Integration Challenges" (combine all 6 skills at expert level)
- Unlock: "Thought Leadership" exercises (premium content)
- For Premium: Access to AI Coach "Expert Mode"
**Monthly Milestone:**
- **"30-Day Streak" Badge** 🔥 (maintain streak for full month)
- **"3-Month Streak" Badge** ⚡
- **"1-Year Streak" Badge** 💎
**Exercise Completion Milestones:**
- **100 Exercises Badge** 💯
- **500 Exercises Badge** 🎯
- **1000 Exercises Badge** 🏆
---
## Badge Display & Gamification
### Profile Badge Showcase:
```
User Profile:
[User Name]
Streak: 47 days 🔥
Skill Mastery:
━━━━━━━━━━━━━━━━━━━━
Hypothesis Generation: 👑 Level 10 (Mastery)
Scenario Speculation: ⭐ Level 9 (Proficient)
Bias Recognition: 📈 Level 6 (Developing)
Argument Evaluation: 🎯 Level 5 (Foundation)
Decision Frameworks: 📈 Level 7 (Developing)
Execution Under Uncertainty: 👑 Level 10 (Mastery)
Achievements Unlocked: 12/50
━━━━━━━━━━━━━━━━━━━━
🔥 30-Day Streak
💯 100 Exercises Completed
👑 Mastery: Hypothesis Generation
👑 Mastery: Execution Under Uncertainty
[+ 8 more badges]
```
### Badge Collection Page:
- Grid of all available badges
- Locked badges shown as silhouettes
- Progress bars for "in progress" achievements
- Social sharing option (Premium): Share badge on LinkedIn/Twitter
---
## Exercise Type Unlocks
### Starter Plan Exercise Types (Always Available):
1. **Daily Featured** - Core progression exercises
2. **Foundation Drills** - Basic skill building
3. **Standard Scenarios** - Moderate complexity
### Unlocked Through Progression (Starter Plan):
**At Level 3 (Foundation Badge):**
- **Foundation Challenges** - Harder variations of basics
**At Level 6 (Developing Badge):**
- **Real-World Scenarios** - Professional/personal contexts
- **Extended Mode Preview** - See first 30 seconds of Extended Mode (Premium tease)
**At Level 9 (Proficient Badge):**
- **Expert Scenarios** - High-complexity situations
- **Teaching Mode** - Explain concepts to validate understanding
**At Level 10 (Mastery Badge):**
- **Mastery Challenges** - Hardest available for this module
- **Custom Practice Builder** - Create focused practice sets
### Premium-Only Exercise Types (Available Anytime):
1. **Extended Mode** (all exercises) - Additional complexity layers
2. **AI-Generated Scenarios** - Unlimited unique exercises
3. **Integration Scenarios** (daily) - Multi-skill combinations beyond weekly
4. **Thought Leadership** - Expert-level philosophical exercises
5. **AI Coach Sessions** - Interactive problem-solving
---
## Progression Dashboard (User View)
**What users see on their homepage:**
```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━
DAILY PROGRESS
Today's Featured Exercise: Bias Recognition
Streak: 47 days 🔥 | Tokens: 3 ❄️
[START TODAY'S EXERCISE]
━━━━━━━━━━━━━━━━━━━━━━━━━━━━
YOUR SKILLS
Hypothesis Generation ████████░░ 80% Level 8
Next Milestone: Proficient Badge (Level 9)
Bias Recognition ████░░░░░░ 40% Level 4
Next Milestone: Foundation Badge (Level 3) - 2 exercises away!
[View All Skills]
━━━━━━━━━━━━━━━━━━━━━━━━━━━━
RECENT ACHIEVEMENTS
🎯 Foundation Badge - Argument Evaluation (2 days ago)
💯 100 Exercises Completed! (1 week ago)
[View All Badges]
━━━━━━━━━━━━━━━━━━━━━━━━━━━━
THIS WEEK'S FOCUS
Based on your progress, we're emphasizing:
• Bias Recognition (your growth area)
• Integration practice
Integration Exercise unlocks in: 3 days
━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```
**What users DON'T see:**
- Difficulty level adjustments
- Performance classifications
- Algorithm decisions
- Learning style detection
- "You're struggling with X" language
**Positive framing only:**
- "Growth area" instead of "weakness"
- "Emphasis on X" instead of "remedial focus"
- "Next milestone coming up!" instead of "stuck at this level"
---
## Technical Implementation Notes
### Database Schema Implications:
**Tables Needed:**
```sql
skill_modules
- id
- name (Hypothesis Generation, Bias Recognition, etc.)
- description
levels
- id
- skill_module_id
- level_number (1-10)
- difficulty_base_score
milestones
- id
- skill_module_id
- level_number (3, 6, 9, 10)
- badge_name
- badge_icon
- unlocks (JSON: what exercise types unlock)
exercises
- id
- skill_module_id
- level_range (1-2, 3-4, etc.)
- difficulty_score (for adaptive matching)
- exercise_type
- question_format (multiple_choice, slider, etc.)
- content (JSON)
user_progress
- user_id
- skill_module_id
- current_level
- progress_percentage (within level)
- recent_scores (array of last 10)
- total_exercises_completed
- badges_earned (array)
user_performance_metrics
- user_id
- skill_module_id
- avg_score
- score_trend (improving/stable/declining)
- avg_completion_time
- consistency_score
- last_calculated (timestamp)
user_exercise_attempts
- user_id
- exercise_id
- attempt_number
- score
- time_taken
- timestamp
adaptive_difficulty_log
- user_id
- skill_module_id
- difficulty_adjustment
- reason (high_performance, struggling, etc.)
- timestamp
badges
- id
- badge_type (level_milestone, streak, exercise_count, etc.)
- name
- description
- icon
- unlock_criteria (JSON)
user_badges
- user_id
- badge_id
- earned_at (timestamp)
```
---
## Summary: Complete Exercise System
**For Users:**
- Seamless, gradually increasing difficulty
- Clear milestones every 3 levels with tangible rewards
- Badge collection and achievement system
- New exercise types unlock as they progress
- Invisible personalization adapting to their needs
- Positive, encouraging framing throughout
**For Business:**
- Clear progression path encourages retention
- Milestone achievements create dopamine hits
- Badge collection drives completion behavior
- Premium upsells at strategic moments (Extended Mode previews)
- Adaptive system maximizes learning effectiveness
- Data collection for future learning style personalization
**For System:**
- Algorithm-based for Starter (no AI costs)
- AI-enhanced for Premium (justified by revenue)
- Invisible adaptation prevents user confusion
- Learning style detection prepares for future features
- Comprehensive data tracking enables continuous improvement