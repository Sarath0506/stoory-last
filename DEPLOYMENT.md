# 🚀 Deployment Guide - Deploy to Vercel

## **Prerequisites**
- ✅ React app is working locally
- ✅ All features are tested
- ✅ Supabase backend is configured

## **Step 1: Prepare for Deployment**

### **1.1 Build the App Locally**
```bash
npm run build
```
This creates a `build` folder with optimized production files.

### **1.2 Test Build Locally**
```bash
npx serve -s build
```
Visit `http://localhost:3000` to ensure the build works.

## **Step 2: Deploy to Vercel**

### **2.1 Install Vercel CLI**
```bash
npm install -g vercel
```

### **2.2 Login to Vercel**
```bash
vercel login
```
Follow the prompts to authenticate.

### **2.3 Deploy the App**
```bash
vercel
```
Follow the prompts:
- Set up and deploy: `Y`
- Which scope: Select your account
- Link to existing project: `N`
- Project name: `stoory-ecommerce` (or your preferred name)
- Directory: `./` (current directory)
- Override settings: `N`

### **2.4 Set Environment Variables**
After deployment, set your Supabase credentials:

```bash
vercel env add REACT_APP_SUPABASE_URL
vercel env add REACT_APP_SUPABASE_ANON_KEY
```

Enter your values:
- `REACT_APP_SUPABASE_URL`: `https://anwldypdizpncotvcwtq.supabase.co`
- `REACT_APP_SUPABASE_ANON_KEY`: Your anon key

### **2.5 Redeploy with Environment Variables**
```bash
vercel --prod
```

## **Step 3: Custom Domain (Optional)**

### **3.1 Add Custom Domain**
1. Go to [Vercel Dashboard](https://vercel.com/dashboard)
2. Select your project
3. Go to Settings → Domains
4. Add your custom domain
5. Follow DNS configuration instructions

## **Step 4: Post-Deployment**

### **4.1 Test All Features**
- ✅ Home page loads
- ✅ Navigation works
- ✅ Authentication (login/signup)
- ✅ Products page with filters
- ✅ Cart functionality
- ✅ Wishlist functionality
- ✅ Checkout process
- ✅ Profile page
- ✅ Order history
- ✅ Mobile responsiveness

### **4.2 Monitor Performance**
- Check Vercel Analytics
- Monitor Core Web Vitals
- Test on different devices

## **Step 5: Continuous Deployment**

### **5.1 Connect GitHub (Recommended)**
1. Push your code to GitHub
2. Connect repository in Vercel
3. Automatic deployments on every push

### **5.2 Manual Deployments**
```bash
vercel --prod
```

## **Troubleshooting**

### **Build Errors**
- Check for TypeScript errors
- Ensure all dependencies are in `package.json`
- Verify environment variables

### **Runtime Errors**
- Check browser console
- Verify Supabase connection
- Test API endpoints

### **Performance Issues**
- Optimize images
- Enable compression
- Use CDN for static assets

## **Environment Variables Reference**

```bash
# Required for Supabase connection
REACT_APP_SUPABASE_URL=https://anwldypdizpncotvcwtq.supabase.co
REACT_APP_SUPABASE_ANON_KEY=your_anon_key_here
```

## **Support**

If you encounter issues:
1. Check Vercel deployment logs
2. Verify environment variables
3. Test locally with `npm run build`
4. Check Supabase dashboard for backend issues

---

## **🎉 Congratulations!**

Your e-commerce app is now deployed and accessible worldwide! 🚀
