window.PlatdoReleaseData.unshift({
  "id": "v19-5-smoother-multiplayer",
  "version": 19.5,
  "date": "2026-11-29",
  "major": true,
  "title": "Smoother multiplayer: your car at once, steadier players and a faster host",
  "thumbnail": "assets/images/b19db288272ad7ab4869.jpg",
  "thumbnailAlt": "A chart of the measurements: host time per step from 11.7 to 7.8 ms, vehicle physics from 8.7 to 4.2 ms, the slowest step from 49.9 to 32.5 ms, and your own car moving on screen 141 ms after pressing go instead of 199",
  "summary": "Driving in an online room no longer waits for the host: the car you drive now moves on your screen the moment you press the keys, the way your walking already did. Other players, people and cars are drawn with a buffer that follows how evenly the host's updates actually arrive, so a patchy connection no longer makes them stop and jump. The host itself does about a third less work each step, so it keeps up better when the room is busy.",
  "sections": [
    {
      "title": "Your own car",
      "items": [
        "Before, the car you drove in a room was drawn from the host's updates: every turn and every press of the accelerator showed up only after a trip to the host and back, which made it feel laggy and jittery.",
        "Now your screen drives a copy of your car with the game's own driving code, straight from your keys, and keeps checking it against the host. Where they differ, the copy is eased across over about a tenth of a second instead of jumping. In tests it stayed within about 10 to 15 cm of the host's car.",
        "With the host on the same computer, the car started moving on screen 141 ms after pressing go instead of 199 ms (most of that is the car's own pick-up). Over the internet it also saves the whole round trip to the host.",
        "Cars and bikes, as the driver. Planes, helicopters and boats, riding as a passenger, and getting in or out are shown from the host as before."
      ]
    },
    {
      "title": "Other players, people and cars",
      "items": [
        "Everything else in a room is drawn a little behind the host so there is always an update on each side to move smoothly between. That gap was always 0.1 s; when updates arrived unevenly it ran out, and people and cars stopped for a moment and then jumped.",
        "Now the gap follows how evenly updates arrive: 0.1 s on a steady connection, up to a quarter of a second on a patchy one, changing slowly so nothing visibly speeds up or slows down.",
        "In a test room, another player walking in a circle was drawn moving evenly every frame, with no stops or jumps."
      ]
    },
    {
      "title": "A faster host",
      "items": [
        "Parked and empty cars that are standing still now rest: the host stops working out their physics until something happens to them, such as a blast, a car shunting them, or someone getting in. With three players, a host step now takes 7.8 ms on average instead of 11.7, and the cars' share went from 8.7 ms to 4.2. The same happens in your own games alone, so they have a little more to spare too.",
        "A police station used to send out its whole staff in one moment when a player came near, which made one step take about 50 ms; officers now come out two at a time.",
        "A host that keeps up means updates go out on time, which is what keeps everything in the room smooth."
      ]
    },
    {
      "title": "Notes",
      "items": [
        "This version comes with a new multiplayer server (V19.5). Run it for the faster host; the smoother drawing works with any recent host.",
        "Next: dining in rooms working like it does when you play alone.",
        "This file starts on a fresh save, like every new file."
      ]
    }
  ]
});
