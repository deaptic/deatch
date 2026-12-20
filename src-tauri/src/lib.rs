mod diagnostics;
mod discord;
mod emotes;
mod feedback;
mod feedlog;
mod graphics;
mod history;
mod link;
mod notifications;
mod platform;
mod previews;
mod remote;
mod reports;
mod translate;
mod tray;
mod twitch;
mod usage;
mod widgets;

pub use link::host as browser_host;

use tauri::Manager;

const LOG_FILE_BYTES: u128 = 5_000_000;
const LOG_FILES_KEPT: usize = 3;

fn bindings() -> tauri_specta::Builder<tauri::Wry> {
    tauri_specta::Builder::<tauri::Wry>::new()
        .error_handling(tauri_specta::ErrorHandlingMode::Throw)
        .dangerously_cast_bigints_to_number()
        .typ::<platform::error::Error>()
        .typ::<twitch::eventsub::EventKind>()
        .constant(
            "EVENTSUB_EVENT_NAMES",
            twitch::eventsub::EventKind::event_names(),
        )
        .events(tauri_specta::collect_events![
            twitch::auth::events::AuthSucceeded,
            twitch::auth::events::AuthFailed,
            twitch::auth::events::SessionEnded,
            twitch::eventsub::events::EventSubConnection,
            twitch::eventsub::events::EventSubRecovered,
            twitch::eventsub::events::ChatStatus,
            twitch::moderation::events::ModeratedChannelsChanged,
            emotes::events::EmoteSetUpdated,
            emotes::events::SevenTvReconnected,
            emotes::events::EmoteSetSwitched,
            emotes::events::SevenTvCosmeticCreated,
            emotes::events::SevenTvEntitlement,
            emotes::events::BttvEmotesChanged,
            emotes::events::BttvReconnected,
            emotes::events::BttvUserUpdated,
            link::events::LinkState,
            link::events::LinkDisconnected,
            link::events::LinkAnswer,
            tray::menu::TrayAction,
        ])
        .commands(tauri_specta::collect_commands![
            feedlog::commands::feedlog_append,
            feedlog::commands::feedlog_page,
            feedlog::commands::feedlog_around,
            feedlog::commands::feedlog_search,
            feedlog::commands::feedlog_chatted_channels,
            feedlog::commands::feedlog_remove,
            feedlog::commands::feedlog_clear,
            twitch::whispers::commands::send_whisper,
            twitch::whispers::commands::whispers_save,
            twitch::whispers::commands::whispers_list,
            twitch::whispers::commands::whispers_mark_read,
            twitch::follow_history::commands::followers_save_page,
            twitch::follow_history::commands::followers_save_finish,
            twitch::follow_history::commands::followers_saved,
            twitch::follow_history::commands::followers_clear,
            discord::commands::discord_connect,
            discord::commands::discord_disconnect,
            discord::commands::discord_set_activity,
            feedback::commands::send_feedback,
            reports::commands::reports_set_enabled,
            reports::commands::reports_set_page,
            remote::commands::remote_get_config,
            remote::commands::remote_save_config,
            translate::commands::translate_message,
            usage::commands::usage_ping,
            usage::commands::usage_last_shutdown,
            twitch::auth::commands::get_device_code,
            twitch::auth::commands::cancel_login,
            twitch::auth::commands::restore_session,
            twitch::auth::commands::revoke_session,
            twitch::eventsub::commands::set_eventsub_channels,
            twitch::streams::commands::get_followed_streams,
            twitch::streams::commands::get_streams,
            twitch::streams::commands::get_streams_from_ids,
            twitch::streams::commands::create_stream_marker,
            twitch::users::commands::get_users,
            twitch::search::commands::search_channels,
            twitch::search::commands::search_categories,
            twitch::search::commands::get_top_categories,
            twitch::chat::commands::send_shoutout,
            twitch::chat::commands::send_chat_message,
            twitch::chat::commands::send_chat_announcement,
            twitch::bits::commands::get_cheermotes,
            twitch::chat::commands::get_chat_settings,
            twitch::chat::commands::update_chat_settings,
            twitch::chat::commands::get_pinned_message,
            twitch::chat::commands::pin_message,
            twitch::chat::commands::unpin_message,
            twitch::chat::commands::get_user_chat_color,
            twitch::chat::commands::update_user_chat_color,
            twitch::chat::commands::get_user_emotes,
            twitch::chat::commands::get_follower_emotes,
            twitch::chat::commands::get_global_emotes,
            twitch::chat::commands::get_global_chat_badges,
            twitch::chat::commands::get_channel_chat_badges,
            twitch::moderation::commands::delete_chat_messages,
            twitch::moderation::commands::ban_user,
            twitch::moderation::commands::unban_user,
            twitch::moderation::commands::get_ban,
            twitch::moderation::commands::get_moderated_channels,
            twitch::moderation::commands::get_unban_requests,
            twitch::moderation::commands::resolve_unban_request,
            twitch::moderation::commands::set_suspicious_status,
            twitch::moderation::commands::get_blocked_terms,
            twitch::moderation::commands::add_blocked_term,
            twitch::moderation::commands::remove_blocked_term,
            twitch::moderation::commands::get_banned_users,
            twitch::moderation::commands::warn_user,
            twitch::moderation::commands::manage_held_automod_message,
            twitch::moderation::commands::get_shield_mode,
            twitch::moderation::commands::update_shield_mode,
            twitch::moderation::commands::get_automod_settings,
            twitch::moderation::commands::update_automod_settings,
            twitch::ads::commands::get_ad_schedule,
            twitch::ads::commands::snooze_next_ad,
            twitch::charity::commands::get_charity_campaign,
            twitch::chatters::commands::get_chatters,
            twitch::chatters::commands::get_channel_moderators,
            twitch::chatters::commands::get_channel_vips,
            twitch::goals::commands::get_goals,
            twitch::schedule::commands::get_schedules,
            twitch::videos::commands::get_last_stream,
            twitch::hype_train::commands::get_hype_train,
            twitch::blocks::commands::get_blocked_users,
            twitch::blocks::commands::block_user,
            twitch::blocks::commands::unblock_user,
            twitch::subscriptions::commands::get_subscription,
            twitch::polls::commands::get_active_poll,
            twitch::polls::commands::create_poll,
            twitch::polls::commands::end_poll,
            twitch::predictions::commands::get_active_prediction,
            twitch::predictions::commands::create_prediction,
            twitch::predictions::commands::end_prediction,
            twitch::channels::commands::add_channel_moderator,
            twitch::channels::commands::remove_channel_moderator,
            twitch::channels::commands::get_channel_details,
            twitch::channels::commands::get_content_labels,
            twitch::channels::commands::add_channel_vip,
            twitch::channels::commands::remove_channel_vip,
            twitch::raids::commands::start_raid,
            twitch::raids::commands::cancel_raid,
            twitch::clips::commands::create_clip,
            twitch::clips::commands::get_top_clips,
            previews::commands::link_preview,
            twitch::channels::commands::get_channel_information,
            twitch::channels::commands::get_followed_at,
            twitch::channels::commands::get_followers,
            twitch::channels::commands::get_follower_count,
            twitch::channels::commands::modify_channel_information,
            twitch::channels::commands::start_commercial,
            emotes::commands::bttv_get_global_emotes,
            emotes::commands::bttv_get_channel_emotes,
            emotes::commands::ffz_get_global_emotes,
            emotes::commands::ffz_get_channel_emotes,
            emotes::commands::ffz_get_room_badges,
            emotes::commands::ffz_get_badges,
            emotes::commands::seventv_get_global_emotes,
            emotes::commands::seventv_get_channel_emotes,
            emotes::commands::seventv_join,
            emotes::commands::seventv_leave,
            emotes::commands::bttv_get_badges,
            emotes::commands::bttv_join_channel,
            emotes::commands::bttv_leave_channel,
            emotes::commands::bttv_broadcast_me,
            history::commands::get_recent_messages,
            link::commands::link_set_muted,
            link::commands::link_focus,
            link::commands::link_close,
            link::commands::link_set_gain,
            link::commands::link_set_compressor,
            link::commands::link_claim_bonus,
            link::commands::link_redeem,
            link::commands::link_claim_drops,
            link::commands::link_request_state,
            notifications::commands::set_taskbar_badge,
            notifications::commands::flash_taskbar,
            graphics::commands::set_hardware_acceleration,
            tray::commands::show_window,
            tray::commands::hide_window,
            tray::commands::tray_update,
            tray::commands::tray_set_icon,
            diagnostics::commands::get_app_stats,
            widgets::commands::widgets_publish,
            widgets::commands::widgets_retain,
            widgets::commands::widgets_address,
        ])
}

const BINDINGS_PATH: &str = concat!(env!("CARGO_MANIFEST_DIR"), "/../src/platform/bindings.ts");

pub fn export_bindings() {
    export_to(&bindings(), std::path::Path::new(BINDINGS_PATH));
}

fn export_to(bindings: &tauri_specta::Builder<tauri::Wry>, path: &std::path::Path) {
    bindings
        .export(specta_typescript::Typescript::default(), path)
        .expect("failed to export typescript bindings");
}

const SCHEMAS: &[platform::db::Schema] = &[
    feedlog::SCHEMA,
    twitch::whispers::SCHEMA,
    twitch::follow_history::SCHEMA,
];

pub fn run() {
    let bindings = bindings();
    #[cfg(debug_assertions)]
    export_to(&bindings, std::path::Path::new(BINDINGS_PATH));
    let invoke_handler = bindings.invoke_handler();
    graphics::apply_startup_flags();
    let mut context = tauri::generate_context!();
    platform::identity::apply(&mut context);
    let mut builder = tauri::Builder::default();
    if !cfg!(debug_assertions) {
        builder = builder.plugin(tauri_plugin_single_instance::init(|app, _, _| {
            tray::bring_to_front(app);
        }));
    }
    builder
        .plugin(
            tauri_plugin_log::Builder::new()
                .level(log::LevelFilter::Info)
                .max_file_size(LOG_FILE_BYTES)
                .rotation_strategy(tauri_plugin_log::RotationStrategy::KeepSome(LOG_FILES_KEPT))
                .target(tauri_plugin_log::Target::new(
                    tauri_plugin_log::TargetKind::Dispatch(
                        tauri_plugin_log::fern::Dispatch::new()
                            .level(log::LevelFilter::Error)
                            .chain(tauri_plugin_log::fern::Output::call(reports::capture)),
                    ),
                ))
                .build(),
        )
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_process::init())
        .plugin(
            tauri_plugin_autostart::Builder::new()
                .args([tray::LOGIN_FLAG])
                .build(),
        )
        .plugin(
            tauri_plugin_window_state::Builder::default()
                .with_state_flags(
                    tauri_plugin_window_state::StateFlags::all()
                        - tauri_plugin_window_state::StateFlags::DECORATIONS
                        - tauri_plugin_window_state::StateFlags::VISIBLE,
                )
                .build(),
        )
        .setup(move |app| {
            platform::keyring::init_store();
            bindings.mount_events(app);
            let http = platform::http::client()?;
            let twitch = twitch::Twitch::new(http.clone(), app.handle().clone());
            twitch::eventsub::spawn(app.handle().clone(), twitch.clone());
            app.manage(twitch);
            reports::spawn(http.clone());
            app.manage(http);

            if !cfg!(debug_assertions) {
                if let Err(e) = link::bridge::register() {
                    log::warn!("browser bridge registration failed: {e}");
                }
            }
            let hosts = link::ipc::Hosts::default();
            link::ipc::start_server(app.handle().clone(), hosts.clone());
            app.manage(hosts);
            app.manage(platform::subscriptions::spawn::<
                emotes::seventv_events::SevenTv,
            >(app.handle().clone()));
            app.manage(platform::subscriptions::spawn::<emotes::bttv_events::Bttv>(
                app.handle().clone(),
            ));
            app.manage(platform::db::Databases::open(SCHEMAS)?);
            feedlog::spawn_pruning(app.handle().clone());
            let page_origin = if cfg!(debug_assertions) {
                app.config().build.dev_url.clone()
            } else {
                None
            };
            app.manage(widgets::start(app.asset_resolver(), page_origin));
            tray::start(app.handle());

            Ok(())
        })
        .manage(discord::DiscordState::default())
        .manage(diagnostics::Monitor::default())
        .on_window_event(graphics::on_window_event)
        .invoke_handler(invoke_handler)
        .build(context)
        .expect("error while building tauri application")
        .run(|app, event| {
            if let tauri::RunEvent::Exit = event {
                app.state::<platform::db::Databases>().close();
            }
        });
}

#[cfg(test)]
mod tests {
    fn normalized(path: &std::path::Path) -> String {
        std::fs::read_to_string(path).unwrap().replace("\r\n", "\n")
    }

    #[test]
    fn committed_bindings_are_current() {
        let fresh = std::env::temp_dir().join("deatch-bindings-check.ts");
        super::export_to(&super::bindings(), &fresh);
        assert!(
            normalized(&fresh) == normalized(std::path::Path::new(super::BINDINGS_PATH)),
            "src/platform/bindings.ts is stale; run `vp run bindings` and commit the result"
        );
    }
}
