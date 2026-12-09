-- Uses caller privileges and existing prototype RLS; does not grant extra table access.
create function public.cityaction_save_ticket(
  p_ticket_id text, p_changes jsonb, p_expected jsonb, p_history jsonb
) returns jsonb language plpgsql security invoker set search_path = public as $$
declare
  v_current public.tickets;
  v_next public.tickets;
  v_key text;
begin
  if jsonb_typeof(p_changes) is distinct from 'object'
     or jsonb_typeof(p_expected) is distinct from 'object'
     or jsonb_typeof(p_history) is distinct from 'array' then
    raise exception 'Invalid ticket change';
  end if;
  if exists (select 1 from jsonb_object_keys(p_changes) k
    where k not in ('category','status','primary_office_id','primary_office_name','lat','lng','barangay_id','barangay_name','confirmation_count','reporter_device_id','reporter_name','mobile_number','description','before_photo_url','after_photo_url','after_photo_approved','rejection_reason','est_sla_label','created_at','dispatched_at','resolved_at','nearest_landmark','dispatch_notes','dispute_rejection_reason','is_proxy_submission','intake_channel')) then
    raise exception 'Unknown or immutable ticket field';
  end if;
  if p_ticket_id is null then
    v_next := jsonb_populate_record(null::public.tickets, p_changes);
    v_next.ticket_id := public.next_ticket_id();
    insert into public.tickets select (v_next).* returning * into v_next;
  else
    select * into v_current from public.tickets where ticket_id = p_ticket_id for update;
    if not found then raise exception 'Report not found'; end if;
    for v_key in select jsonb_object_keys(p_changes) loop
      if not (p_expected ? v_key) or
         (to_jsonb(v_current)->v_key) is distinct from (p_expected->v_key) then
        raise exception 'Report changed on another device. Refresh before trying again.';
      end if;
    end loop;
    v_next := jsonb_populate_record(v_current, p_changes);
    update public.tickets set category = v_next.category, status = v_next.status, primary_office_id = v_next.primary_office_id, primary_office_name = v_next.primary_office_name, lat = v_next.lat, lng = v_next.lng, barangay_id = v_next.barangay_id, barangay_name = v_next.barangay_name, confirmation_count = v_next.confirmation_count, reporter_device_id = v_next.reporter_device_id, reporter_name = v_next.reporter_name, mobile_number = v_next.mobile_number, description = v_next.description, before_photo_url = v_next.before_photo_url, after_photo_url = v_next.after_photo_url, after_photo_approved = v_next.after_photo_approved, rejection_reason = v_next.rejection_reason, est_sla_label = v_next.est_sla_label, created_at = v_next.created_at, dispatched_at = v_next.dispatched_at, resolved_at = v_next.resolved_at, nearest_landmark = v_next.nearest_landmark, dispatch_notes = v_next.dispatch_notes, dispute_rejection_reason = v_next.dispute_rejection_reason, is_proxy_submission = v_next.is_proxy_submission, intake_channel = v_next.intake_channel
      where ticket_id = p_ticket_id returning * into v_next;
  end if;
  insert into public.ticket_history(ticket_id, old_status, new_status, changed_by, note, changed_at)
    select v_next.ticket_id, h.old_status, h.new_status, h.changed_by, h.note, h.changed_at
    from jsonb_to_recordset(p_history) as h(old_status text, new_status text, changed_by text, note text, changed_at timestamptz);
  return to_jsonb(v_next) || jsonb_build_object('history', coalesce((
    select jsonb_agg(to_jsonb(h) - 'id' order by h.changed_at, h.id)
    from public.ticket_history h where h.ticket_id = v_next.ticket_id
  ), '[]'::jsonb));
end;
$$;
revoke all on function public.cityaction_save_ticket(text,jsonb,jsonb,jsonb) from public;
grant execute on function public.cityaction_save_ticket(text,jsonb,jsonb,jsonb) to anon, authenticated;
