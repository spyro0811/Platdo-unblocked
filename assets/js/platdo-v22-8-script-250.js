window.PlatdoReleaseData.unshift({
  "id": "v17-7-bank-robberies",
  "version": 17.7,
  "date": "2026-11-28",
  "major": false,
  "title": "Bank robberies",
  "thumbnail": "assets/images/7f8f61cb7d8e093cf913.jpg",
  "thumbnailAlt": "A robbery at Rimberio: tellers with their hands up behind the counter and the robbery panel in the corner",
  "summary": "All five banks can be robbed. Hold a gun on one of the staff to start, empty the teller drawers, blow the vault door with four sticky bombs, take the cash off the shelves, and get away before the police countdown runs out.",
  "sections": [
    {
      "title": "Starting a robbery",
      "items": [
        "Go into a bank while it is open and hold a gun on one of the staff for a moment (or hurt one of them). Walking in never starts anything.",
        "The tellers and clerks stop and put their hands up, the customers run out, and the bank's alarm goes off. The doors stay open until the robbery is over, even after 9:00 PM."
      ]
    },
    {
      "title": "The cash",
      "items": [
        "Each teller window's drawer holds its share of the bank's register cash. Walk up to a window and press the interact key (F) to take it; the notes fly into your hands and the window shows EMPTY.",
        "The vault opens with four of your own sticky bombs on its door, set off together with N. Fewer than four and the door holds; nobody can set off anyone else's.",
        "The blast fills the room with smoke, sparks and debris and the heavy door swings open on its hinge. Nothing is paid when it opens: walk in and take the cash off the shelves and the table, one section at a time (F). The vault slowly empties until it says VAULT EMPTY.",
        "The money is the owner's balancing: First National $5,000 + $40,000, Pacific Trust $7,500 + $47,000, Ironwood $10,000 + $54,000, Metro Federal $12,500 + $60,000, Rimberio $15,000 + $67,000. It goes straight into your normal wallet."
      ]
    },
    {
      "title": "The police",
      "items": [
        "Every robbery has its bank's police countdown: 5:00 at First National, 4:30 at Pacific Trust, 4:00 at Ironwood, 3:00 at Metro Federal, 2:00 at Rimberio. It keeps running wherever you go and never restarts.",
        "When it runs out the police respond with the game's own wanted stars: 2 at First National, 3 at Pacific Trust and Ironwood, 4 at Metro Federal, 5 at Rimberio. Leaving the bank does not lose them."
      ]
    },
    {
      "title": "The robbery panel",
      "items": [
        "While you are in or near a bank being robbed, a panel under your money and stars shows the bank, what is happening, the register and vault cash taken, the sticky bombs on the door (0/4 to 4/4), the total and the countdown.",
        "It hides behind your phone and is smaller on phones. On a phone the interact and Detonate buttons do the same as F and N."
      ]
    },
    {
      "title": "After a robbery",
      "items": [
        "Once the countdown is over (or the bank is empty) and everyone has left, the bank shuts while it recovers: 15 minutes at First National up to 30 at Rimberio. It says BANK TEMPORARILY UNAVAILABLE at the door and on the map.",
        "Then the drawers and the vault are full again and the vault door is shut and locked. It is never closed on anyone, and a bank that recovers at night opens at 8:00 AM.",
        "Each bank keeps its own robbery: the others stay open. Your save remembers it, so reloading never refills a bank early or pays the same drawer twice."
      ]
    },
    {
      "title": "Online",
      "items": [
        "This update comes with a new multiplayer server, V17.7. Everyone in a room shares each bank's robbery: one countdown, the same drawers and vault cash (each paid once, to whoever takes it), the vault door, and the recovery. Only the robber gets the stars.",
        "Fixed: online, pressing the interact key right next to a bank's vault door could open it.",
        "Next: police stations.",
        "This file starts on a fresh save, like every new file."
      ]
    }
  ]
});
