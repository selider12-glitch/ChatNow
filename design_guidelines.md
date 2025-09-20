# Real-Time Chat Application Design Guidelines

## Design Approach
**Reference-Based Approach**: Taking inspiration from modern messaging platforms like Discord, Slack, and WhatsApp while maintaining the existing dark theme aesthetic from the provided HTML interface.

## Core Design Elements

### A. Color Palette
**Dark Mode Primary** (matching existing interface):
- Background: 220 13% 9% (dark slate)
- Surface: 220 13% 13% (elevated surfaces)
- Primary: 217 91% 60% (blue accent)
- Success: 142 69% 58% (green for online status)
- Text Primary: 210 40% 98% (near white)
- Text Secondary: 215 20% 65% (muted gray)
- Border: 217 32% 17% (subtle borders)

**Light Mode Secondary**:
- Background: 0 0% 100% (pure white)
- Surface: 220 14% 96% (light gray)
- Same accent colors with adjusted opacity

### B. Typography
- **Primary Font**: Inter (Google Fonts) - clean, readable for chat messages
- **Sizes**: text-sm for timestamps, text-base for messages, text-lg for user names
- **Weights**: font-medium for user names, font-normal for messages

### C. Layout System
**Tailwind Spacing Units**: Consistent use of 2, 4, 6, 8, 12, 16
- Padding: p-4 for containers, p-2 for compact elements
- Margins: m-2 for small gaps, m-4 for section spacing
- Heights: h-8 for input fields, h-12 for user avatars

### D. Component Library

**Chat Interface Components**:
- **Message Bubbles**: Rounded corners (rounded-lg), different alignment for sent/received
- **User List**: Compact cards with avatar, name, and online indicator
- **Input Area**: Sticky bottom with send button and typing indicators
- **Status Indicators**: Small colored dots (online: green, offline: gray)
- **Timestamps**: Subtle, right-aligned text-xs
- **System Messages**: Centered, italic, muted color for join/leave notifications

**Navigation & Controls**:
- **Theme Toggle**: Existing sun/moon icons preserved
- **User Profile**: Avatar with hover states showing user details
- **Message Actions**: Minimal hover-revealed options

**Real-time Indicators**:
- **Online Status**: Bright green dot with subtle pulse animation
- **Typing Indicator**: Three animated dots in message area
- **Connection Status**: Subtle indicator in header

### E. User Experience Patterns

**Message Flow**:
- Messages appear with gentle slide-in animation (duration-200)
- Auto-scroll to latest message on new messages
- Timestamp grouping for messages sent within 5 minutes

**Responsive Behavior**:
- Mobile: Side drawer for user list
- Desktop: Fixed sidebar with user list always visible
- Collapsible panels for better space utilization

**Accessibility Features**:
- High contrast maintained across dark/light modes
- Keyboard navigation for all interactive elements
- Screen reader friendly message announcements
- Focus indicators on all clickable elements

## Visual Hierarchy
1. **Active conversations** - Highest contrast and prominence
2. **User input area** - Always accessible and clearly defined
3. **User list** - Secondary but easily scannable
4. **System notifications** - Subtle but noticeable
5. **Timestamps and metadata** - Minimal visual weight

## Interaction States
- **Hover**: Subtle background color shifts (opacity-10)
- **Active**: Deeper color with scale-95 transform
- **Focus**: Blue ring outline matching primary color
- **Disabled**: Reduced opacity-50 with cursor-not-allowed

The design maintains the existing sophisticated dark theme while adding the necessary visual cues for real-time communication, ensuring users can easily distinguish between different message types, user states, and system feedback.