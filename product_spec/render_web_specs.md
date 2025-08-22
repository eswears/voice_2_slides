Example SPEC, not the actual spec for this project, so adapt to the usecase for this project

General
Name
A unique name for your Web Service.

dynamo_webapp

Edit
Region
Your services in the same region can communicate over a private network.

Oregon (US West)
Instance Type
Standard
1 CPU
2 GB
Update
Build & Deploy
Repository
The repository used for your Web Service.

https://github.com/eswears/dynamo_webapp

Edit
Branch
The Git branch to build and deploy.


master

Edit
Git Credentials
User providing the credentials to pull the repository.

eswears@gmail.com (you)
Use My Credentials
Root DirectoryOptional
If set, Render runs commands from this directory instead of the repository root. Additionally, code changes outside of this directory do not trigger an auto-deploy. Most commonly used with a monorepo.

dynamo_web_app

Edit
Build Filters
Include or ignore specific paths in your repo when determining whether to trigger an auto-deploy. Paths are relative to your repo's root directory. Learn more.


Edit
Included Paths
Changes that match these paths will trigger a new build.


Add Included Path
Ignored Paths
Changes that match these paths will not trigger a new build.


Add Ignored Path
Build Command
Render runs this command to build your app before each deploy.

dynamo_web_app/ $
rm -rf node_modules package-lock.json && npm install --production=false && npm run build

Edit
Pre-Deploy CommandOptional
Render runs this command before the start command. Useful for database migrations and static asset uploads.

dynamo_web_app/ $

Edit
Start Command
Render runs this command to start your app with each deploy.

dynamo_web_app/ $
npm run start

Edit
Auto-Deploy
By default, Render automatically deploys your service whenever you update its code or configuration. Disable to handle deploys manually. Learn more.


On Commit

Edit
Deploy Hook
Your private URL to trigger a deploy for this server. Remember to keep this a secret.