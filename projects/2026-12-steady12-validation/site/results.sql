-- Use ?src=test on your own visits; they are left out here.
SELECT CASE WHEN GROUPING_SRC = 1 THEN 'TOTAL' ELSE src END AS source, visitors, picked_plan,
       ROUND(100.0 * picked_plan / NULLIF(visitors, 0), 1) AS pct
FROM (
  SELECT 0 AS GROUPING_SRC, src, COUNT(DISTINCT CASE WHEN event='view' THEN sid END) AS visitors,
         COUNT(DISTINCT CASE WHEN event='plan' THEN sid END) AS picked_plan
  FROM events WHERE src <> 'test' GROUP BY src
  UNION ALL
  SELECT 1, '', COUNT(DISTINCT CASE WHEN event='view' THEN sid END),
         COUNT(DISTINCT CASE WHEN event='plan' THEN sid END)
  FROM events WHERE src <> 'test'
) ORDER BY GROUPING_SRC DESC, visitors DESC;
