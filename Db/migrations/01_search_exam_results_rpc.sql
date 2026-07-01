CREATE OR REPLACE FUNCTION search_exam_results(
  p_type text,
  p_term text,
  p_region text,
  p_gender text,
  p_distinction_count int,
  p_distinction_subjects text[],
  p_page int,
  p_limit int
)
RETURNS TABLE (
  region text,
  seat_prefix text,
  seat_number text,
  student_name text,
  distinctions text[],
  total_count int
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_offset int;
  v_sql text;
  v_conds text[] := array[]::text[];
  v_term_cleaned text;
  v_has_term boolean := false;
  v_has_prefix boolean := false;
  v_has_number boolean := false;
  v_prefix text;
  v_number text;
BEGIN
  v_offset := (p_page - 1) * p_limit;
  v_term_cleaned := trim(p_term);

  -- 1. Search Mode & Term
  IF p_type = 'name' AND v_term_cleaned <> '' THEN
    v_conds := array_append(v_conds, 'student_name ILIKE $1');
    v_has_term := true;
  ELSIF p_type = 'seat' AND v_term_cleaned <> '' THEN
    -- Parse prefix and number
    DECLARE
      v_match text[];
    BEGIN
      v_match := regexp_matches(v_term_cleaned, '^([^\d]+)\s*(\d+)$');
      IF array_length(v_match, 1) = 2 THEN
        v_conds := array_append(v_conds, 'seat_prefix = $2');
        v_conds := array_append(v_conds, 'seat_number = $3');
        v_prefix := trim(v_match[1]);
        v_number := trim(v_match[2]);
        v_has_prefix := true;
        v_has_number := true;
      ELSE
        v_conds := array_append(v_conds, 'seat_prefix = $2');
        v_prefix := v_term_cleaned;
        v_has_prefix := true;
      END IF;
    EXCEPTION WHEN OTHERS THEN
      v_conds := array_append(v_conds, 'seat_prefix = $2');
      v_prefix := v_term_cleaned;
      v_has_prefix := true;
    END;
  END IF;

  -- 2. Region Filter
  IF p_region IS NOT NULL AND p_region <> 'all' THEN
    v_conds := array_append(v_conds, 'region = $4');
  END IF;

  -- 3. Gender Filter (uniform names starting with Maung or Ma)
  IF p_gender = 'male' THEN
    v_conds := array_append(v_conds, 'student_name LIKE ''မောင်%''');
  ELSIF p_gender = 'female' THEN
    v_conds := array_append(v_conds, '(student_name LIKE ''မ%'' AND student_name NOT LIKE ''မောင်%'')');
  END IF;

  -- 4. Distinction Count Filter (accounting for NULL columns representing 0 distinctions)
  IF p_distinction_count IS NOT NULL AND p_distinction_count >= 0 THEN
    IF p_distinction_count = 0 THEN
      v_conds := array_append(v_conds, '(distinctions IS NULL OR cardinality(distinctions) = 0)');
    ELSE
      v_conds := array_append(v_conds, 'cardinality(distinctions) = $5');
    END IF;
  END IF;

  -- 5. Distinction Subjects Filter
  IF p_distinction_subjects IS NOT NULL AND array_length(p_distinction_subjects, 1) > 0 THEN
    v_conds := array_append(v_conds, 'distinctions @> $6');
  END IF;

  -- Construct query with total matched count
  v_sql := 'SELECT region, seat_prefix, seat_number, student_name, distinctions, (COUNT(*) OVER())::int AS total_count FROM exam_results';
  IF array_length(v_conds, 1) > 0 THEN
    v_sql := v_sql || ' WHERE ' || array_to_string(v_conds, ' AND ');
  END IF;

  v_sql := v_sql || ' ORDER BY seat_prefix, seat_number LIMIT ' || p_limit::text || ' OFFSET ' || v_offset::text;

  RETURN QUERY EXECUTE v_sql
    USING 
      CASE WHEN v_has_term THEN '%' || v_term_cleaned || '%' ELSE NULL END,  -- $1
      v_prefix,                                                             -- $2
      v_number,                                                             -- $3
      p_region,                                                             -- $4
      p_distinction_count,                                                  -- $5
      p_distinction_subjects;                                               -- $6
END;
$$;
