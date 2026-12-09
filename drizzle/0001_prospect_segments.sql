ALTER TABLE `prospects` ADD `segments` text DEFAULT '[]' NOT NULL;--> statement-breakpoint
UPDATE `prospects` SET `segments` = CASE `segment`
	WHEN 'breeder_pension' THEN '["pension","breeder"]'
	WHEN 'groomer_pension' THEN '["pension","groomer"]'
	ELSE json_array(`segment`)
END WHERE `segment` IS NOT NULL;--> statement-breakpoint
UPDATE `interviews` SET `debrief` = json_set(`debrief`, '$.signals.segment', json(
	CASE json_extract(`debrief`, '$.signals.segment')
		WHEN 'breeder_pension' THEN '["pension","breeder"]'
		WHEN 'groomer_pension' THEN '["pension","groomer"]'
		ELSE json_array(json_extract(`debrief`, '$.signals.segment'))
	END
)) WHERE json_type(`debrief`, '$.signals.segment') = 'text';
