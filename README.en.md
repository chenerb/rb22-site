# Max Verstappen Driver Profile and RB22 Engineering Lab

[简体中文](README.md) · **English**

[Driver homepage](https://chenerb.github.io/rb22-site/) · [RB22 Engineering Lab](https://chenerb.github.io/rb22-site/lab.html)

Explore milestones in Max Verstappen’s career on the homepage. In the Lab, drag to rotate the Three.js car model, move the slider to separate its components, or select a part for a closer look. The guided tour visits all ten parts in numerical order and can be paused and resumed. The homepage and Lab share your language preference.

## Run locally

With Python 3 installed, run the following command from the repository root. The pages, model code and Three.js dependencies are included in `dist/`.

```sh
python3 -m http.server 8226 --bind 127.0.0.1 --directory dist
```

If you have both npm and Python 3 installed, `npm start` launches the same server.

Open the [local homepage](http://127.0.0.1:8226/) or the [local Lab](http://127.0.0.1:8226/lab.html). After editing files in `dist/`, refresh the browser to see your changes. Press `Ctrl+C` in the terminal to stop the server.

## Deploy automatically from main

1. Before editing, switch to `main` and pull the latest changes.

   ```sh
   git switch main
   git pull --ff-only origin main
   ```

2. Preview your changes locally, review the diff and stage the files you want to publish. For example, after editing the Lab page, run the following commands.

   ```sh
   git status --short
   git add dist/lab.html
   git diff --cached
   git commit -m "Update the Lab page"
   git push origin main
   ```

3. Each push to `main` triggers the [Publish RB22 to Pages workflow](.github/workflows/pages.yml). It checks both HTML entry points and the JavaScript syntax, then publishes `dist/` to GitHub Pages. Follow the build and deployment in the [Actions run history](https://github.com/chenerb/rb22-site/actions/workflows/pages.yml).

After deployment, compare `source_commit` in the [live release metadata](https://chenerb.github.io/rb22-site/release.json) with the commit you pushed. Run `git rev-parse HEAD` to see your current local commit.
