# Wonder Lab

**A hands-on science lab for a third grader.** Each topic his class covers becomes a set of small experiments he can tap, drag and pour his way through, with a friendly guide who explains everything out loud.

Live at **https://wonderlab.camp**

## What it's like

You start on a map of the Lab's grounds. Each topic is a building along a winding trail (a greenhouse for **Plants & Seeds**, a little weather station for **Weather & Water**, a brick power station with a wind turbine for **Electricity & Magnets**), and a little bean seed named **Pip** walks to whichever one you tap. The grounds are full of things to poke: a pond with a frog, a flower bed that calls a bee, a rock with a pill bug under it. Tap Pip and he shares a fact from something you've already explored. Every badge plants something new in a Badge Garden on the map, and the greenhouse fills with plants as the stars add up. The map follows the clock and the seasons, and if you tap a cloud, it rains. Six critters hide around the grounds; find them all for the Explorer badge. Inside, every activity is a small hands-on scene:

- **Meet the Plant:** tap roots, stem, leaves, flower and pod to learn their jobs.
- **Open a Seed:** soak a bean, peel it, split it, and find the baby plant inside.
- **Flower Lab:** take a flower apart, then help a bee pollinate it.
- **Produce Lab:** cut open tomatoes, celery, radishes and more, look for seeds, and sort fruits from vegetables.
- **Grow a Bean:** water it, give it sun, and watch it go from seed to pods.
- **Seed Travel:** four ways seeds get around.
- **Leaf Factory:** give a leaf sunlight, water and air, and watch it make sugar and oxygen (photosynthesis).
- **Thirsty Celery:** color the water and watch it climb a celery stalk to the leaves.
- **Light Seeker:** move a lamp and watch a seedling bend toward it; tip the cup and the roots still grow down.
- **Plant Needs:** a fair test. Guess which bean plant will do best, let a week go by, and see what water and light do.
- **Plant Quiz:** stars for answers right on the first try.

**Weather & Water** follows the class's weather unit:

- **Water Cycle:** warm a lake with the sun, drag the vapor up into a cloud, make it rain or snow, and follow the river home.
- **Terrarium:** build a jar garden layer by layer, close the lid, and watch a tiny water cycle inside.
- **Cloud Maker:** grow cumulus, stratus and cirrus clouds, overfill one into a thunderstorm, and make it snow.
- **Cloud Names:** a cloud's name is a clue to its shape, its height and its rain. Build all nine, from cirrus to cumulonimbus, and spot a jet's contrail (from NASA GLOBE's *Do You Know That Clouds Have Names?*).
- **Cloud in a Bottle:** the classic experiment: warm water, a puff of smoke, squeeze and let go to make a cloud, and squeeze again to make it vanish.
- **Weather Station:** change the weather and read a thermometer, wind vane, anemometer, rain gauge and barometer.
- **Weather Quiz:** stars for answers right on the first try.

**Electricity & Magnets** grew out of a homemade dynamo:

- **Build a Dynamo:** crank a magnet between loops of wire to light a bulb and find three animals hiding in the dark. Spin faster, add loops or use a bigger magnet for more light.
- **Inside the Wire:** slide a magnet through a coil and watch the electrons in a close-up of the wire. Swap copper for aluminum, iron or plastic: the push stays the same, but the flow changes.
- **AC and DC:** the dynamo in slow motion. Follow the electrons back and forth, then see a rectifier send them one way to charge a battery.
- **Save It for Later:** charge a battery and a capacitor, stop spinning, and find out which one lasts and which one flashes.
- **Make a Magnet:** wrap a nail with wire and switch on an electromagnet to pick up paper clips.
- **Circuit Builder:** close the loop to light a bulb, then test a coin, foil, an eraser and a stick to sort conductors from insulators.
- **What Does the Spinning?:** a bike, wind, water and steam each turn a generator.
- **Electricity Quiz:** stars for answers right on the first try.

Pip reads every line aloud. Discoveries earn stars and badges, finished topics earn trophies, and they're all on display in the **Trophy Hall**.

## Grown-ups

Parents and teachers sign in with an emailed one-time code (no passwords) to set up a family or a class. Accounts are invite-only for now. Each child gets a profile with a nickname and their own Pip color; a teacher can turn on secret pictures so classmates stay out of each other's profiles, and print a login card for every child with a QR code. Kids join with their group code (or by scanning their card), tap their name, and their stars follow them from device to device. Visitors can try it all in a demo that never leaves their browser.

## How it's built

- **Drawn and voiced in the browser:** every picture is drawn in code and every sound effect is synthesized, with no images and no libraries.
- **Recorded narration:** Pip's lines are pre-recorded with AI text-to-speech in five voices. The default is Cedar, a calm, natural voice; kids and grown-ups can pick another one, including a young, cheerful kid voice, in Settings.
- **Paced for a young kid:** Pip finishes explaining before the next tap counts.
- **Tested by playing:** an automated playthrough runs every activity on each change.
- **Ready for more topics:** a [design guide](docs/design.md) keeps the look consistent as new ones are added.

## Claude Code setup

The repo comes with a Claude Code setup in `.claude/`, so new topics and changes follow the same rules:

- **`/new-topic` and `/new-activity`:** plan and build a new class topic or activity in the house style.
- **`/record-voice`:** record Pip's new lines and check every clip.
- **`/walkthrough`:** play through every activity in a headless browser.
- **`/ship`:** take a change from branch to pull request to deploy.
- **Activity skill:** how an activity is put together.
- **Kid-content reviewer:** an agent that checks new text for a third grader.
- **Build check:** a hook that rebuilds and checks the page after every edit.

## How it's hosted

A static site and a small serverless API on AWS, defined in Terraform and deployed by GitHub Actions on every merge.

```mermaid
flowchart LR
  visitor([Browser]) --> dns[Route 53]
  dns --> cdn[CloudFront]
  cert[ACM certificate] -.-> cdn
  cdn --> bucket[(S3)]
  cdn -->|/api| fn[Lambda]
  fn --> db[(DynamoDB)]
  visitor -->|sign-in codes| cognito[Cognito]
  cognito --> ses[SES email]
  gh[GitHub Actions] -->|deploy| bucket
```

- **S3:** stores the site.
- **CloudFront:** serves it over HTTPS, and the API at `/api`.
- **Lambda:** the API, in Node.js with no dependencies.
- **DynamoDB:** grown-ups' groups, kid profiles and their progress.
- **Cognito and SES:** grown-up sign-in with emailed one-time codes.
- **ACM:** the certificate.
- **Route 53:** DNS for `wonderlab.camp`, plus the email-signing records.

## Repo

```
src/      the app
api/      the API (one Lambda) and its tests
voice/    Pip's narration
tests/    the automated playthrough and the accounts tests
infra/    Terraform
docs/     the design guide
.claude/  the Claude Code setup
```

## Built with

JavaScript (Canvas 2D, Web Audio), Python, OpenAI text-to-speech, Terraform, AWS, GitHub Actions, Playwright, Claude Code.
