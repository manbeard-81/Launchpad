# Prompt Leverager - Mobile App Design

## Overview

**Prompt Leverager** is a mobile app that transforms weak or generic AI prompts into optimized, task-specific prompts, then routes them to the most appropriate AI tool for execution. The app acts as an intelligent intermediary between users and specialized AI services, ensuring better results through prompt enhancement and intelligent task routing.

---

## Screen List

1. **Home Screen** — Entry point with quick-start options
2. **Prompt Input Screen** — Text input for the user's initial prompt
3. **Enhanced Prompt Review Screen** — Display the AI-enhanced prompt with edit capability
4. **Task Classification Screen** — Show detected task type and routing decision
5. **Results Screen** — Display results from the executed AI tool
6. **History Screen** — View past prompts and results
7. **Settings Screen** — App configuration and preferences

---

## Primary Content and Functionality

### Home Screen
- **Purpose:** Quick access to main features and recent history
- **Content:**
  - Hero section: "Enhance Your AI Prompts"
  - Two primary CTAs: "New Prompt" and "View History"
  - Quick stats: Number of prompts enhanced, average improvement score
  - Recent prompt cards (last 3-5 prompts)
- **Functionality:**
  - Tap "New Prompt" → Navigate to Prompt Input Screen
  - Tap recent card → Navigate to Results Screen for that prompt
  - Tap "View History" → Navigate to History Screen

### Prompt Input Screen
- **Purpose:** Capture the user's initial (weak) prompt
- **Content:**
  - Large text input field with placeholder: "Paste your AI prompt here..."
  - Character count indicator
  - "Enhance" button (primary action)
  - Optional: "Examples" link showing sample weak prompts
- **Functionality:**
  - User types or pastes their prompt
  - Tap "Enhance" → Send to backend for enhancement and classification
  - Show loading state while processing
  - On success → Navigate to Enhanced Prompt Review Screen

### Enhanced Prompt Review Screen
- **Purpose:** Show the enhanced prompt and allow refinement before execution
- **Content:**
  - Original prompt (read-only, collapsible)
  - Enhanced prompt (editable text field)
  - Detected task type badge (e.g., "Image Generation", "Research", "Writing")
  - Confidence score (0-100%)
  - "Execute" button (primary action)
  - "Regenerate" button (secondary action)
- **Functionality:**
  - User can edit the enhanced prompt if desired
  - Tap "Execute" → Route to appropriate AI tool and display results
  - Tap "Regenerate" → Re-enhance the original prompt with different parameters
  - Show loading state while executing

### Task Classification Screen
- **Purpose:** Transparent display of how the app classified the task
- **Content:**
  - Task type (e.g., "Image Generation", "Code Generation", "Research", "Writing", "General")
  - Confidence percentage
  - Reasoning (brief explanation of why this classification was chosen)
  - Recommended AI tool(s)
  - Option to override classification
- **Functionality:**
  - Tap "Use This Classification" → Proceed with execution
  - Tap "Change Classification" → Show picker to manually select task type

### Results Screen
- **Purpose:** Display the output from the executed AI tool
- **Content:**
  - Task type and enhanced prompt (header)
  - Results container (varies by task type):
    - **Image Generation:** Display generated image(s) with download/share buttons
    - **Code Generation:** Syntax-highlighted code with copy button
    - **Research:** Formatted text with citations
    - **Writing:** Formatted text with word count
    - **General:** Plain text response
  - Metadata: Execution time, tokens used (if applicable)
  - Action buttons: "Save", "Share", "Regenerate", "Back to Home"
- **Functionality:**
  - Tap "Save" → Store result in history
  - Tap "Share" → System share sheet
  - Tap "Regenerate" → Re-execute with same enhanced prompt
  - Tap "Back to Home" → Return to home screen

### History Screen
- **Purpose:** Browse all past prompts and results
- **Content:**
  - Search/filter bar (by task type, date, keyword)
  - List of past prompts with:
    - Original prompt preview
    - Task type badge
    - Timestamp
    - Quick action buttons (view, delete)
- **Functionality:**
  - Tap item → Navigate to Results Screen
  - Swipe to delete (with confirmation)
  - Tap filter → Filter by task type or date range

### Settings Screen
- **Purpose:** Configure app behavior and preferences
- **Content:**
  - API key management (if needed)
  - Default task type preference
  - Theme toggle (light/dark)
  - Clear history button
  - About section
- **Functionality:**
  - Toggle settings and save preferences
  - Tap "Clear History" → Confirmation dialog → Delete all history

---

## Key User Flows

### Flow 1: Enhance and Execute a Prompt
1. User taps "New Prompt" on Home Screen
2. User enters a weak prompt on Prompt Input Screen
3. User taps "Enhance"
4. App sends prompt to backend for enhancement and classification
5. App displays Enhanced Prompt Review Screen
6. User reviews enhanced prompt and taps "Execute"
7. App routes to appropriate AI tool and displays Results Screen
8. User views results and can save, share, or regenerate

### Flow 2: Browse History and Re-execute
1. User taps "View History" on Home Screen
2. User browses past prompts on History Screen
3. User taps a past prompt
4. App displays Results Screen for that prompt
5. User can tap "Regenerate" to re-execute or "Back to Home" to return

### Flow 3: Refine and Re-enhance
1. User is on Enhanced Prompt Review Screen
2. User edits the enhanced prompt
3. User taps "Execute"
4. App executes with the modified prompt
5. App displays Results Screen

---

## Color Choices

| Element | Color | Hex | Usage |
|---------|-------|-----|-------|
| **Primary** | Electric Blue | `#0A7EA4` | Buttons, accents, highlights |
| **Background** | Off-White (Light) / Near-Black (Dark) | `#FFFFFF` / `#151718` | Screen backgrounds |
| **Surface** | Light Gray (Light) / Dark Gray (Dark) | `#F5F5F5` / `#1E2022` | Cards, panels |
| **Foreground** | Dark Gray (Light) / Off-White (Dark) | `#11181C` / `#ECEDEE` | Primary text |
| **Muted** | Medium Gray | `#687076` / `#9BA1A6` | Secondary text, hints |
| **Success** | Green | `#22C55E` / `#4ADE80` | Success states, checkmarks |
| **Warning** | Amber | `#F59E0B` / `#FBBF24` | Warnings, cautions |
| **Error** | Red | `#EF4444` / `#F87171` | Errors, destructive actions |

---

## Design Principles

1. **Mobile-First & One-Handed:** All interactive elements positioned within thumb reach; minimal scrolling required for primary actions.
2. **Clear Information Hierarchy:** Most important information (enhanced prompt, task type, results) displayed prominently.
3. **Transparent Processing:** Users always see what the app is doing (enhancement, classification, execution).
4. **Minimal Friction:** Direct paths to core actions; no unnecessary screens or steps.
5. **iOS-Aligned Design:** Follows Apple Human Interface Guidelines for consistent, native feel.

---

## Technical Architecture

### Frontend (React Native + Expo)
- **State Management:** React Context + AsyncStorage for local history
- **API Communication:** Axios for backend calls
- **Styling:** NativeWind (Tailwind CSS)

### Backend (Node.js + Express)
- **Prompt Enhancement:** LLM API (Manus built-in)
- **Task Classification:** LLM-based classification logic
- **AI Tool Routing:** Integration layer for multiple AI services
- **Database:** PostgreSQL (optional, for user accounts and cross-device sync)

### Supported AI Tools
- **Image Generation:** Manus image generation API
- **Code Generation:** Manus LLM API
- **Research:** Manus research/web search API
- **Writing:** Manus LLM API
- **General:** Manus LLM API

---

## Success Metrics

- Prompt enhancement improves user satisfaction (measured via in-app feedback)
- Task classification accuracy > 90%
- Average execution time < 5 seconds
- User retention: 40%+ weekly active users
- History feature adoption: 60%+ of users view past results
