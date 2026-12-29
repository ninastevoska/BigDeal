import { supabase } from '@/data/supabase/client';

// Priljubljene ponudbe trenutnega uporabnika.
// Neprijavljen uporabnik nima shranjenih ponudb.
export const savedOffersRepository = {
  async getSavedOfferIds(): Promise<Set<string>> {
    const { data: { session }, error: sessionError } =
        await supabase.auth.getSession();

    if (sessionError) throw sessionError;

    if (!session) return new Set<string>();

    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError) throw authError;
    if (!user) return new Set<string>();// {}
// id.ji vseh priljubljenih ponudb trenutno prijavljenega uporabnika
    const { data, error } = await supabase
      .from('saved_offers')
      .select('offer_id')
      .eq('user_id', user.id);

    if (error) throw error; // pretvorba podatkov pridobljenih iz baze v set ki vsebuje samo id je priljubljenih ponudb
    return new Set((data ?? []).map(item => item.offer_id));
  },

  async toggle(offerId: string, isSaved: boolean): Promise<'saved' | 'removed' | 'sign-in-required'> {

    const { data: { session }, error: sessionError } =
        await supabase.auth.getSession();

    if (sessionError) throw sessionError;

    if (!session) return 'sign-in-required';
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError) throw authError;
    if (!user) return 'sign-in-required';

    const result = isSaved
      ? await supabase.from('saved_offers').delete()
          .eq('user_id', user.id)
          .eq('offer_id', offerId)
      : await supabase.from('saved_offers').insert({
          user_id: user.id,
          offer_id: offerId,
        });

    if (result.error) throw result.error;
    return isSaved ? 'removed' : 'saved';
  },
};
