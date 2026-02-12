import { Request, Response, NextFunction } from 'express';

export function managerSessionMiddleware(req: Request, res: Response, next: NextFunction) {
  if (req.cookies) {
    const managerSession = req.cookies.manager_session;
    
    if (managerSession && !req.get('apikey')) {
      req.headers['apikey'] = managerSession;
    }
  }
  
  next();
}
