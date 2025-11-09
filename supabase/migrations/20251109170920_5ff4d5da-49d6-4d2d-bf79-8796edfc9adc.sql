-- Create enum types
CREATE TYPE public.app_role AS ENUM ('admin', 'user', 'responder');
CREATE TYPE public.emergency_category AS ENUM ('accident', 'crime', 'disaster');
CREATE TYPE public.sos_status AS ENUM ('pending', 'active', 'resolved', 'cancelled');
CREATE TYPE public.responder_status AS ENUM ('online', 'busy', 'offline');

-- Create profiles table
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT,
  phone TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Create user_roles table
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL DEFAULT 'user',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, role)
);

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Create responders table
CREATE TABLE public.responders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  status public.responder_status NOT NULL DEFAULT 'offline',
  latitude DECIMAL(10, 8),
  longitude DECIMAL(11, 8),
  last_location_update TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.responders ENABLE ROW LEVEL SECURITY;

-- Create sos_events table
CREATE TABLE public.sos_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  category public.emergency_category NOT NULL,
  status public.sos_status NOT NULL DEFAULT 'pending',
  latitude DECIMAL(10, 8) NOT NULL,
  longitude DECIMAL(11, 8) NOT NULL,
  description TEXT,
  audio_transcript TEXT,
  qr_code TEXT UNIQUE,
  responder_id UUID REFERENCES public.responders(id),
  ai_confidence DECIMAL(3, 2),
  ai_detected_keywords TEXT[],
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  resolved_at TIMESTAMPTZ
);

ALTER TABLE public.sos_events ENABLE ROW LEVEL SECURITY;

-- Create ai_logs table
CREATE TABLE public.ai_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sos_event_id UUID REFERENCES public.sos_events(id) ON DELETE CASCADE,
  model_used TEXT NOT NULL,
  input_text TEXT,
  detected_category public.emergency_category,
  confidence_score DECIMAL(3, 2),
  keywords_detected TEXT[],
  false_alarm BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.ai_logs ENABLE ROW LEVEL SECURITY;

-- Create security definer function for role checking
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role public.app_role)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

-- RLS Policies for profiles
CREATE POLICY "Users can view their own profile"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can update their own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id);

CREATE POLICY "Admins can view all profiles"
  ON public.profiles FOR SELECT
  USING (public.has_role(auth.uid(), 'admin'));

-- RLS Policies for user_roles
CREATE POLICY "Users can view their own roles"
  ON public.user_roles FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Admins can manage all roles"
  ON public.user_roles FOR ALL
  USING (public.has_role(auth.uid(), 'admin'));

-- RLS Policies for responders
CREATE POLICY "Responders can view their own data"
  ON public.responders FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Responders can update their own data"
  ON public.responders FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can view all responders"
  ON public.responders FOR SELECT
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Admins can manage all responders"
  ON public.responders FOR ALL
  USING (public.has_role(auth.uid(), 'admin'));

-- RLS Policies for sos_events
CREATE POLICY "Users can view their own SOS events"
  ON public.sos_events FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own SOS events"
  ON public.sos_events FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own SOS events"
  ON public.sos_events FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Responders can view assigned SOS events"
  ON public.sos_events FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.responders
      WHERE responders.user_id = auth.uid()
      AND responders.id = sos_events.responder_id
    )
  );

CREATE POLICY "Admins can view all SOS events"
  ON public.sos_events FOR SELECT
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update all SOS events"
  ON public.sos_events FOR UPDATE
  USING (public.has_role(auth.uid(), 'admin'));

-- RLS Policies for ai_logs
CREATE POLICY "Users can view AI logs for their SOS events"
  ON public.ai_logs FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.sos_events
      WHERE sos_events.id = ai_logs.sos_event_id
      AND sos_events.user_id = auth.uid()
    )
  );

CREATE POLICY "Admins can view all AI logs"
  ON public.ai_logs FOR SELECT
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "System can insert AI logs"
  ON public.ai_logs FOR INSERT
  WITH CHECK (true);

-- Create trigger function for updated_at
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- Create triggers for updated_at
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_responders_updated_at
  BEFORE UPDATE ON public.responders
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_sos_events_updated_at
  BEFORE UPDATE ON public.sos_events
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Create function to handle new user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', '')
  );
  
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'user');
  
  RETURN NEW;
END;
$$;

-- Create trigger for new user signup
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Enable realtime for sos_events
ALTER PUBLICATION supabase_realtime ADD TABLE public.sos_events;
ALTER PUBLICATION supabase_realtime ADD TABLE public.responders;